// Only reviewed code is selectable. No user-provided endpoints or dynamic imports.
import {openRouter} from './openrouter.mjs'

const registry = new Map([['openrouter', openRouter]])

export function configuredProvider(id = process.env.STUDY_AI_PROVIDER ?? 'openrouter') {
  if (id === 'off') return null
  const create = registry.get(id)
  if (!create) throw new Error('Unknown STUDY_AI_PROVIDER')
  return create()
}

// v1: opt-in, adult-only, free, code redirect and one question at a time.
export function describe(provider) {
  if (!provider) return null
  const {id,name,notice,manageUrl,authOrigin,policy} = provider
  if (!/^[a-z][a-z0-9-]{0,39}$/.test(id) || !name || !notice ||
      policy?.audience !== 'adult' || policy?.billing !== 'free-only' ||
      policy?.data !== 'question-stem' || policy?.capability !== 'hint-v1' ||
      !['authorization','exchange','hint'].every(k=>typeof provider[k]==='function')) {
    throw new Error('Unsupported Study hint provider')
  }
  if (new URL(authOrigin).protocol !== 'https:' || new URL(authOrigin).origin !== authOrigin ||
      new URL(manageUrl).protocol !== 'https:') throw new Error('Invalid provider URL')
  // Never forward credentials or implementation details via /status.
  return Object.freeze({id,name,notice,manageUrl})
}

export function authorizationUrl(provider,origin,flow) {
  const url=new URL(provider.authorization(origin,flow))
  if(url.origin!==provider.authOrigin || url.username || url.password)
    throw new Error('Unexpected authorization origin')
  return url.href
}

export async function requestHint(provider,credential,stem) {
  const result=await provider.hint(credential,stem)
  if(typeof result!=='string'||!result.trim())throw new Error('Missing hint')
  return result.trim().slice(0,600)
}
