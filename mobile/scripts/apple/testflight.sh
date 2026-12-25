#!/usr/bin/env bash
set -euo pipefail
umask 077
app=$(cd "$(dirname "$0")/../.." && pwd)
root=$(dirname "$app")
bundle_id=com.duayenalper.study
team=5DAV8FYX23
version=$(awk '/^version: /{sub(/\+.*/,"",$2);print $2}' "$app/pubspec.yaml")
signing=$(mktemp -d "${RUNNER_TEMP:-/tmp}/study-signing.XXXXXX")
keychain="$signing/study.keychain-db"
archive="$signing/Study.xcarchive"
export ASC_KEY_PATH="$signing/AuthKey.p8"
key_id=${ASC_KEY_ID:?}
if [[ ! "$key_id" =~ ^[A-Za-z0-9]+$ ]]; then echo 'App Store Connect anahtar kimliği geçersiz.' >&2; exit 1; fi
key_dir="$HOME/.appstoreconnect/private_keys"
key_file="$key_dir/AuthKey_$key_id.p8"
profile_id=''
cleanup(){
  if [[ -n "$profile_id" ]]; then
    rm -f "$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles/$profile_id.mobileprovision" \
      "$HOME/Library/MobileDevice/Provisioning Profiles/$profile_id.mobileprovision"
  fi
  rm -f "$key_file"
  security delete-keychain "$keychain" >/dev/null 2>&1 || true
  rm -rf "$signing"
}
# This signing script is run on an ephemeral macOS Actions runner.
if [[ "${CI:-}" != true || -e "$key_file" ]]; then
  echo 'İmzalama için ayrılmış bir CI çalıştırıcısı gerekli.' >&2
  rmdir "$signing"
  exit 1
fi
trap cleanup EXIT
node - "$signing" <<'JS'
const fs=require('node:fs'); const folder=process.argv[2];
fs.writeFileSync(`${folder}/AuthKey.p8`,process.env.ASC_KEY_P8,{mode:0o600});
fs.writeFileSync(`${folder}/certificate.p12`,Buffer.from(process.env.IOS_SIGNING_P12,'base64'),{mode:0o600});
fs.writeFileSync(`${folder}/profile.mobileprovision`,Buffer.from(process.env.IOS_PROVISIONING_PROFILE,'base64'),{mode:0o600});
JS
security cms -D -i "$signing/profile.mobileprovision" > "$signing/profile.plist"
profile_id=$(python3 - "$signing/profile.plist" "$team" "$bundle_id" <<'PY'
from datetime import datetime, timezone
import plistlib, sys, uuid
with open(sys.argv[1], 'rb') as file:
    p = plistlib.load(file)
e = p['Entitlements']
team, bundle = sys.argv[2:]
expiration = p['ExpirationDate'].replace(tzinfo=timezone.utc)
if p.get('TeamIdentifier') != [team] or e.get('application-identifier') != f'{team}.{bundle}':
    raise SystemExit('Profil, mevcut Duayen Study kimliğine ait değil.')
if expiration <= datetime.now(timezone.utc) or p.get('ProvisionedDevices') or p.get('ProvisionsAllDevices') or e.get('get-task-allow'):
    raise SystemExit('Geçerli bir App Store dağıtım profili gerekli.')
print(uuid.UUID(p['UUID']).__str__().upper())
PY
)
number=$(node "$app/scripts/apple/app_store.mjs" next-build)
password=$(openssl rand -hex 24)
echo "::add-mask::$password"
security create-keychain -p "$password" "$keychain"
security set-keychain-settings -lut 21600 "$keychain"
security unlock-keychain -p "$password" "$keychain"
security import "$signing/certificate.p12" -k "$keychain" -P "$IOS_SIGNING_PASSWORD" -T /usr/bin/codesign -T /usr/bin/security >/dev/null
security set-key-partition-list -S apple-tool:,apple: -s -k "$password" "$keychain" >/dev/null
security list-keychains -d user -s "$keychain"
security find-identity -v -p codesigning "$keychain" | grep -q 'Apple Distribution'
for profile_dir in "$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles" "$HOME/Library/MobileDevice/Provisioning Profiles"; do
  mkdir -p "$profile_dir"
  cp "$signing/profile.mobileprovision" "$profile_dir/$profile_id.mobileprovision"
done
mkdir -p "$key_dir"
cp "$ASC_KEY_PATH" "$key_file"
python3 - "$signing/export.plist" "$team" "$bundle_id" "$profile_id" <<'PY'
import plistlib, sys
path, team, bundle, profile = sys.argv[1:]
with open(path, 'wb') as file:
    plistlib.dump({'method':'app-store-connect','destination':'export','teamID':team,'signingStyle':'manual',
        'signingCertificate':'Apple Distribution','provisioningProfiles':{bundle:profile},
        'manageAppVersionAndBuildNumber':False},file)
PY
cd "$app"
flutter build ios --release --config-only --build-name "$version" --build-number "$number"
xcodebuild -workspace ios/Runner.xcworkspace -scheme Runner -configuration Release -destination 'generic/platform=iOS' \
  -archivePath "$archive" archive CODE_SIGN_STYLE=Manual "DEVELOPMENT_TEAM=$team" \
  'CODE_SIGN_IDENTITY=Apple Distribution' "PROVISIONING_PROFILE=$profile_id" "PROVISIONING_PROFILE_SPECIFIER=$profile_id"
xcodebuild -exportArchive -archivePath "$archive" -exportPath "$signing/export" -exportOptionsPlist "$signing/export.plist"
shopt -s nullglob
ipa=("$signing/export/"*.ipa)
if [[ ${#ipa[@]} -ne 1 ]]; then echo 'Tek bir imzalı iOS paketi bekleniyor.' >&2; exit 1; fi
python3 - "${ipa[0]}" "$bundle_id" "$version" "$number" <<'PY'
import plistlib, re, sys, zipfile
path, bundle, version, build = sys.argv[1:]
with zipfile.ZipFile(path) as ipa:
    info = [n for n in ipa.namelist() if re.fullmatch(r'Payload/[^/]+\.app/Info\.plist',n)]
    if len(info) != 1:
        raise SystemExit('IPA uygulama paketi doğrulanamadı.')
    plist = plistlib.loads(ipa.read(info[0]))
actual = [plist.get(k) for k in ('CFBundleIdentifier','CFBundleShortVersionString','CFBundleVersion')]
if actual != [bundle, version, build]:
    raise SystemExit('IPA uygulama veya sürüm kimliği beklenen değerle eşleşmiyor.')
PY
xcrun altool --upload-app --type ios --file "${ipa[0]}" --apiKey "$key_id" --apiIssuer "$ASC_ISSUER_ID"
if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
  echo "TestFlight yüklemesi Apple tarafından alındı. Sürüm \`$version ($number)\`." >> "$GITHUB_STEP_SUMMARY"
fi
node "$root/mobile/scripts/apple/app_store.mjs" status "$version" "$number"
