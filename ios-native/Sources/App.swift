import SwiftUI
import UIKit

private let brand=Color(red:29/255,green:78/255,blue:216/255)
private let teal=Color(red:13/255,green:148/255,blue:136/255)
private let warningText="Sorular ve cevaplar yapay zekâ ile oluşturulmuştur. Doğruluğu garanti edilmez. Bu çalışma gerçek bir TYT sınavı değildir, ÖSYM ile bağlantısı yoktur ve gerçek TYT'ye benzeme iddiası taşımaz."
private let letters=["A","B","C","D","E"]
private let reasons=["Konu eksiği","Dikkat hatası","İşlem hatası","Yanlış yorum","Süre yetmedi","Diğer"]
@main struct StudyApp:App { var body:some Scene { WindowGroup { RootView() } } }

final class StudyStore:ObservableObject {
    @Published var data=StudyData()
    @Published var result:ExamAttempt?
    @Published var notice:String?
    let bank:[Question]
    private let key="duayen.study.native.v1"
    private var canWrite=true
    init() {
        if let url=Bundle.main.url(forResource:"Questions",withExtension:"json"),let raw=try? Data(contentsOf:url),let qs=try? Bank.load(data:raw) {bank=qs} else {bank=[]}
        if let raw=UserDefaults.standard.data(forKey:key) {
            do { data=try JSONDecoder().decode(StudyData.self,from:raw) }
            catch {canWrite=false;notice="Kayıt okunamadı; mevcut kayıt korunuyor. Bu oturumun işlemleri kalıcı kaydedilmeyecek."; return}
        }
        if let a=data.active,a.remaining()==0 { finish() }
    }
    func save(){ guard canWrite else{return}; do {UserDefaults.standard.set(try JSONEncoder().encode(data),forKey:key)} catch {notice="Kayıt yazılamadı."} }
    func start(_ kind:ExamKind) {
        guard data.active==nil,kind.questions(in:bank).count==kind.count else{return}
        result=nil;data.active=ExamAttempt(kind:kind);save()
    }
    var current:Question? { guard let a=data.active else{return nil};let qs=a.kind.questions(in:bank);guard qs.indices.contains(a.index) else{return nil};return qs[a.index] }
    func change(_ mutate:(inout ExamAttempt)->Void) { guard var a=data.active else{return};guard a.remaining()>0 else{finish();return};mutate(&a);data.active=a;save() }
    func select(_ answer:Int?,id:Int) {guard let q=current,q.id==id else{return};change{$0.select(answer,for:q)} }
    func classify(_ code:Confidence,id:Int) {
        guard let q=current,q.id==id,let a=data.active else{return}
        change{ $0.classify(q,as:code);if $0.index+1<a.kind.count{$0.index+=1} }
    }
    func navigate(_ index:Int) {guard let a=data.active,(0..<a.kind.count).contains(index) else{return};change{$0.index=index}}
    func advance(id:Int) { guard let q=current,q.id==id,let a=data.active else{return};if a.index+1<a.kind.count {change{if $0.answers[id]==nil && $0.confidence[id]==nil{$0.classify(q,as:.skip)};$0.index+=1}} }
    func finish(){guard let a=data.complete() else{return};result=a;save()}
    func timeCheck(){ if let a=data.active,a.remaining()==0 {finish()} }
    func ink(_ strokes:[[Point]],id:Int){guard current?.id==id else{return}; change{$0.ink[id]=strokes}}
    func reason(_ reason:String,id:Int) {data.errorReasons[id]=reason;save()}
    func understand(_ id:Int){data.understood.insert(id);save()}
    func toggleNight(){data.night.toggle();save()}
}
struct RootView:View {
    @StateObject var store=StudyStore()
    @State private var solving=false
    @State private var showWarning=false
    @Environment(\.scenePhase) var phase
    private let tick=Timer.publish(every:1,on:.main,in:.common).autoconnect()
    var body:some View {
        Group {
            if let result=store.result {
                ResultsView(attempt:result,bank:store.bank,store:store,onHome:{store.result=nil;solving=false})
            } else if solving,store.data.active != nil {
                ExamView(store:store,onHome:{solving=false})
            } else {
                HomeView(store:store,onStart:{kind in store.start(kind);solving=true},onResume:{solving=true})
            }
        }.preferredColorScheme(store.data.night ? .dark:.light).tint(brand)
        .onAppear {showWarning = !store.data.acknowledged;store.timeCheck()}
        .onReceive(tick){_ in store.timeCheck()}
        .onChange(of:phase){ p in if p == .active {store.timeCheck()} else{store.save()} }
        .alert("Önemli bilgi",isPresented:$showWarning){Button("Anladım"){store.data.acknowledged=true;store.save()}} message:{Text(warningText)}
    }
}
private extension View {
    func panel()->some View { self.padding(16).frame(maxWidth:.infinity,alignment:.leading).background(Color(uiColor:.secondarySystemGroupedBackground)).clipShape(RoundedRectangle(cornerRadius:20)) }
    func pill()->some View { self.padding(.horizontal,12).padding(.vertical,8).background(Color(uiColor:.tertiarySystemFill)).clipShape(Capsule()) }
}
struct HomeView:View {
    @ObservedObject var store:StudyStore
    let onStart:(ExamKind)->Void
    let onResume:()->Void
    @State private var filter="Tümü"
    @State private var selected:LearningEntry?
    @State private var showHistory=false
    var weak:[LearningEntry] {store.data.weak(bank:store.bank)}
    var body:some View {
        ScrollView {
            VStack(alignment:.leading,spacing:18){
                HStack{
                    VStack(alignment:.leading,spacing:4){
                        (Text("Duayen ").foregroundColor(.primary)+Text("Study").foregroundColor(brand)).font(.system(size:29,weight:.heavy))
                        Text("Temel TYT alıştırmaları").font(.subheadline).foregroundColor(.secondary)
                    }
                    Spacer()
                    Button(action:store.toggleNight){Image(systemName:store.data.night ? "sun.max.fill":"moon.fill").font(.title3).pill()}.accessibilityLabel("Görünümü değiştir")
                }
                VStack(alignment:.leading,spacing:6){Label("Yapay zekâ ile hazırlanmış örnek",systemImage:"info.circle").font(.subheadline.bold());Text(warningText).font(.caption).fixedSize(horizontal:false,vertical:true)}.padding(12).background(Color.orange.opacity(0.13)).clipShape(RoundedRectangle(cornerRadius:14))
                if store.bank.isEmpty { Text("Sorular yüklenemedi.").foregroundColor(.red) }
                else if let a=store.data.active {
                    Button(action:onResume){HStack{Image(systemName:"play.circle.fill").font(.title2);VStack(alignment:.leading){Text("Denemeye devam et").font(.headline);Text("\(a.kind.count) soru · \(a.index+1). soru").font(.subheadline)};Spacer();Image(systemName:"chevron.right")}.padding(16).foregroundColor(.white).background(brand).clipShape(RoundedRectangle(cornerRadius:20))}
                    Text("Yeni deneme başlatmak için açık denemeyi bitir.").font(.caption).foregroundColor(.secondary)
                }
                Text("Denemeler").font(.title2.bold())
                VStack(spacing:10){
                    ForEach(ExamKind.allCases){kind in
                        Button {onStart(kind)} label:{
                            HStack(spacing:14) {
                                Image(systemName:kind.symbol).font(.title3.bold()).frame(width:44,height:44).background(kind == .full ? Color.white.opacity(0.18):brand.opacity(0.1)).foregroundColor(kind == .full ? .white:brand).clipShape(RoundedRectangle(cornerRadius:12))
                                VStack(alignment:.leading,spacing:5){Text(kind.title).font(.headline).foregroundColor(kind == .full ? .white:.primary);Text("\(kind.count) soru · \(kind.minutes) dk").font(.subheadline).foregroundColor(kind == .full ? .white.opacity(0.85):.secondary)}
                                Spacer();Image(systemName:"chevron.right").font(.footnote.bold()).foregroundColor(kind == .full ? .white:.secondary)
                            }.padding(14).background(kind == .full ? brand:Color(uiColor:.secondarySystemGroupedBackground)).clipShape(RoundedRectangle(cornerRadius:17))
                        }.buttonStyle(.plain).disabled(store.data.active != nil || store.bank.isEmpty).opacity(store.data.active == nil ? 1:0.5)
                    }
                }
                HStack{Text("Yanlışlarım").font(.title2.bold());Spacer();Button("Geçmiş"){showHistory=true}.font(.subheadline.bold())}
                VStack(alignment:.leading,spacing:12){
                    HStack{metric("Yanlış",weak.filter{$0.result == .wrong}.count,.red);metric("Boş",weak.filter{$0.result == .blank}.count,.orange);metric("Kararsız doğru",weak.filter{$0.result == .correct}.count,teal)}
                    if weak.isEmpty {Text("Denemeyi tamamladığında yanlış ve boş soruların, konu ve güven bilgileriyle burada görünecek.").font(.subheadline).foregroundColor(.secondary)}
                    else {
                        ScrollView(.horizontal,showsIndicators:false){HStack{ForEach(["Tümü","Yanlış","Boş","Eminim ama yanlış","Tahmin ettim ama doğru"],id:\.self){f in Button(f){filter=f}.font(.caption.bold()).pill().background(filter==f ? brand.opacity(0.18):.clear).clipShape(Capsule())}}}
                        let entries=weak.filter{e in filter=="Tümü" || filter==e.result.rawValue || (filter=="Eminim ama yanlış" && e.result == .wrong && e.code == .sure) || (filter=="Tahmin ettim ama doğru" && e.result == .correct && e.code == .guess)}
                        ForEach(Dictionary(grouping:entries,by:{ $0.question.section }).keys.sorted(),id:\.self){section in
                            let rows=entries.filter{$0.question.section==section}
                            Text("\(section) · \(rows.count)").font(.subheadline.bold()).foregroundColor(brand)
                            ForEach(rows){entry in Button{selected=entry} label:{LearningRow(entry:entry,reason:store.data.errorReasons[entry.id])}.buttonStyle(.plain)}
                        }
                        if entries.isEmpty {Text("Bu filtrede soru yok.").font(.caption).foregroundColor(.secondary)}
                    }
                }.panel()
                HStack{Link("Gizlilik",destination:URL(string:"https://pdf.duayenalper.com/ios-study/privacy.html")!);Spacer();Text("Cihazında saklanır").foregroundColor(.secondary);Spacer();Link("Destek",destination:URL(string:"https://pdf.duayenalper.com/ios-study/support.html")!)}.font(.caption)
                if let notice=store.notice { Text(notice).font(.caption).foregroundColor(.red) }
            }.padding(20).frame(maxWidth:780).frame(maxWidth:.infinity)
        }.background(Color(uiColor:.systemGroupedBackground))
        .sheet(item:$selected){e in DetailView(entry:e,store:store)}
        .sheet(isPresented:$showHistory){NavigationView{List{ForEach(store.data.history){a in let s=Stats(a,a.kind.questions(in:store.bank));Button{showHistory=false;store.result=a}label:{VStack(alignment:.leading,spacing:5){Text(a.kind.title).font(.headline);Text("\(s.correct) doğru · \(s.wrong) yanlış · \(s.blank) boş").font(.caption).foregroundColor(.secondary)}}};if store.data.history.isEmpty {Text("Henüz tamamlanmış deneme yok.")}}.navigationTitle("Deneme geçmişi").toolbar{ToolbarItem(placement:.cancellationAction){Button("Kapat"){showHistory=false}}}}}
    }
    func metric(_ name:String,_ value:Int,_ color:Color)->some View {VStack(alignment:.leading,spacing:4){Text("\(value)").font(.title2.bold()).foregroundColor(color);Text(name).font(.caption2).foregroundColor(.secondary)}.frame(maxWidth:.infinity,alignment:.leading)}
}
enum ToolMode { case swipe,pen,eraser }
struct ExamView:View {
    @ObservedObject var store:StudyStore
    let onHome:()->Void
    @State private var mode:ToolMode = .swipe
    @State private var zoom:Double=1
    @State private var blankReady=false
    @State private var shownAt=Date()
    @State private var now=Date()
    @State private var draft:[Point]=[]
    @State private var dragOffset:CGSize = .zero
    @State private var finishPrompt=false
    @State private var grid=false
    @State private var settings=false
    @State private var lastPrompt=false
    @Environment(\.accessibilityReduceMotion) var reduceMotion
    private let tick=Timer.publish(every:1,on:.main,in:.common).autoconnect()
    var body:some View {
        if let a=store.data.active,let q=store.current {
            GeometryReader { geo in
                VStack(spacing:8) {
                    toolbar(a,q)
                    ProgressView(value:Double(a.index+1),total:Double(a.kind.count)).tint(brand).accessibilityLabel("Soru ilerlemesi")
                    HStack { Text(q.section).font(.subheadline.bold()).foregroundColor(brand);Spacer();Text("\(a.index+1) / \(a.kind.count)").font(.system(.subheadline,design:.monospaced).weight(.medium)) }.padding(.horizontal,4)
                    if geo.size.height < 480 && geo.size.width > 600 {
                        HStack(alignment:.top,spacing:12){questionSurface(q,a).frame(maxWidth:.infinity,maxHeight:.infinity);VStack{optical(q,a);navigation(a,q);Spacer()}.frame(width:300)}
                    } else {
                        questionSurface(q,a).frame(maxWidth:.infinity,maxHeight:.infinity)
                        optical(q,a)
                        navigation(a,q)
                    }
                }.padding(.horizontal,12).padding(.vertical,6).frame(maxWidth:900).frame(maxWidth:.infinity,maxHeight:.infinity)
                .background(Color(uiColor:.systemGroupedBackground))
            }
            .onChange(of:q.id){_ in blankReady=false;shownAt=Date();draft=[];dragOffset = .zero}
            .onReceive(tick){t in now=t; if t.timeIntervalSince(shownAt)>=SwipeCode.blankHint {blankReady=true};store.timeCheck()}
            .alert("Denemeyi bitir?",isPresented:$finishPrompt){Button("Devam et",role:.cancel){};Button("Bitir ve sonuçları gör",role:.destructive){store.finish()}}message:{Text("Cevaplar ve yanlışların deneme sonunda gösterilecek.")}
            .sheet(isPresented:$grid){gridView(a)}
            .sheet(isPresented:$settings){NavigationView{Form{Toggle("Eminlik sınıflandırması",isOn:Binding(get:{store.data.confidenceEnabled},set:{store.data.confidenceEnabled=$0;store.save()}));Toggle("Gece teması",isOn:Binding(get:{store.data.night},set:{store.data.night=$0;store.save()}));Text("Geri bildirim: Deneme sonunda").foregroundColor(.secondary);Text(warningText).font(.caption)}.navigationTitle("Ayarlar").toolbar{ToolbarItem(placement:.confirmationAction){Button("Bitti"){settings=false}}}}}
        }
    }
    func navigation(_ a:ExamAttempt,_ q:Question)->some View {
        HStack(spacing:12){
            Button{store.navigate(a.index-1)}label:{Label("Önceki",systemImage:"chevron.left").font(.subheadline.bold()).padding(8)}.disabled(a.index==0)
            Spacer()
            Button{grid=true}label:{Image(systemName:"square.grid.3x3.fill").font(.title3).padding(8)}.accessibilityLabel("Soru listesi")
            Spacer()
            Button{if a.index==a.kind.count-1{finishPrompt=true}else{store.advance(id:q.id)}}label:{Text(a.index==a.kind.count-1 ? "Bitir":"Sonraki").font(.subheadline.bold())+Text(" ›").font(.headline)}.padding(9)
        }
    }
    func toolbar(_ a:ExamAttempt,_ q:Question)->some View{
        HStack(spacing:2){
            tool("chevron.left","Ana sayfa",false){onHome()}
            tool("pencil.tip","Kalem",mode == .pen){mode = mode == .pen ? .swipe:.pen}
            tool("eraser","Silgi",mode == .eraser){mode = mode == .eraser ? .swipe:.eraser}
            tool("arrow.uturn.backward","Geri al",false){var strokes=a.ink[q.id] ?? [];if !strokes.isEmpty{strokes.removeLast();store.ink(strokes,id:q.id)}}
            tool("minus.magnifyingglass","Küçült",false){zoom=max(0.8,zoom-0.1)}
            tool("plus.magnifyingglass","Büyüt",false){zoom=min(1.4,zoom+0.1)}
            Spacer(minLength:0)
            let r=a.remaining(now:now)
            Text(String(format:"%02d:%02d",r/60,r%60)).font(.system(size:15,weight:.bold,design:.monospaced)).foregroundColor(r<300 ? .red:brand).accessibilityLabel("Kalan süre \(r/60) dakika \(r%60) saniye")
            tool("gearshape","Ayarlar",false){settings=true}
        }
    }
    func tool(_ image:String,_ label:String,_ selected:Bool,_ action:@escaping()->Void)->some View{
        Button(action:action){Image(systemName:image).font(.system(size:16,weight:.semibold)).frame(minWidth:32,minHeight:40).foregroundColor(selected ? .white:.primary).background(selected ? brand:.clear).clipShape(RoundedRectangle(cornerRadius:10))}.buttonStyle(.plain).accessibilityLabel(label).accessibilityAddTraits(selected ? .isSelected:[])
    }
    func questionSurface(_ q:Question,_ a:ExamAttempt)->some View {
        GeometryReader{g in
            ZStack {
                RoundedRectangle(cornerRadius:20).fill(Color(uiColor:.secondarySystemGroupedBackground))
                let scale = min(zoom,g.size.height < 255 ? 0.83:1.4)
                VStack(alignment:.leading,spacing:g.size.height<255 ? 7:14) {
                    Text(q.prompt).font(.system(size:19*scale,weight:.semibold)).fixedSize(horizontal:false,vertical:true)
                    VStack(alignment:.leading,spacing:g.size.height<255 ? 4:9) {
                        ForEach(q.options.indices,id:\.self){i in HStack(alignment:.top,spacing:9){Text(letters[i]+")").font(.system(size:16*scale,weight:.semibold));Text(q.options[i]).font(.system(size:16*scale)).fixedSize(horizontal:false,vertical:true)}}
                    }
                    Spacer(minLength:0)
                }.padding(18).frame(maxWidth:.infinity,maxHeight:.infinity,alignment:.topLeading)
                Canvas{ctx,size in
                    for stroke in (a.ink[q.id] ?? []) + (draft.isEmpty ? []:[draft]) {
                        guard let first=stroke.first else{continue}
                        var path=Path();path.move(to:CGPoint(x:first.x*size.width,y:first.y*size.height));for p in stroke.dropFirst(){path.addLine(to:CGPoint(x:p.x*size.width,y:p.y*size.height))}
                        ctx.stroke(path,with:.color(store.data.night ? .white:.black),style:StrokeStyle(lineWidth:2.4,lineCap:.round,lineJoin:.round))
                    }
                }.allowsHitTesting(false)
            }.clipShape(RoundedRectangle(cornerRadius:20)).contentShape(Rectangle())
            .offset(mode == .swipe && !reduceMotion ? CGSize(width:dragOffset.width*0.18,height:dragOffset.height*0.12):.zero)
            .gesture(DragGesture(minimumDistance:mode == .swipe ? 12:0).onChanged{value in
                let point=Point(x:Double(max(0,min(g.size.width,value.location.x))/max(1,g.size.width)),y:Double(max(0,min(g.size.height,value.location.y))/max(1,g.size.height)))
                if mode == .pen {draft.append(point)}
                else if mode == .eraser {let strokes=(store.data.active?.ink[q.id] ?? []).filter{!$0.contains{hypot($0.x-point.x,$0.y-point.y)<0.035}};store.ink(strokes,id:q.id)}
                else if a.answers[q.id] != nil || blankReady {dragOffset=value.translation}
            }.onEnded{value in
                if mode == .pen { if !draft.isEmpty{store.ink((store.data.active?.ink[q.id] ?? [])+[draft],id:q.id)};draft=[] }
                else if mode == .swipe { if a.answers[q.id] != nil || blankReady {swipe(value.translation,q,a)};withAnimation(.easeOut(duration:0.2)){dragOffset = .zero} }
            })
        }
    }
    func swipe(_ delta:CGSize,_ q:Question,_ a:ExamAttempt){
        guard let direction=SwipeCode.direction(dx:Double(delta.width),dy:Double(delta.height)) else{return}
        let answered=store.data.active?.answers[q.id] != nil
        if store.data.confidenceEnabled{ advance(SwipeCode.code(direction,answered:answered),q,a) } else { if a.index==a.kind.count-1{finishPrompt=true}else{store.advance(id:q.id)} }
    }
    func advance(_ code:Confidence,_ q:Question,_ a:ExamAttempt){
        withAnimation(reduceMotion ? nil:.easeOut(duration:0.22)){store.classify(code,id:q.id)}
        if a.index==a.kind.count-1{finishPrompt=true}
    }
    func optical(_ q:Question,_ a:ExamAttempt)->some View {
        VStack(spacing:9) {
            HStack {Text(a.answers[q.id].map{"Seçilen: "+letters[$0]} ?? "Optik işaretleme").font(.caption.weight(.semibold));Spacer();Button("Boş bırak"){store.select(nil,id:q.id);blankReady=true}.font(.caption.bold())}
            HStack(spacing:7){
                ForEach(0..<5){i in
                    let selected=a.answers[q.id]==i
                    Button {store.select(i,id:q.id);blankReady=false} label:{Text(letters[i]).font(.headline).frame(maxWidth:.infinity,minHeight:42).foregroundColor(selected ? .white:.primary).background(selected ? brand:Color(uiColor:.tertiarySystemFill)).clipShape(Capsule())}.buttonStyle(.plain)
                        .accessibilityLabel("Şık "+letters[i]).accessibilityAddTraits(selected ? .isSelected:[])
                        .simultaneousGesture(DragGesture(minimumDistance:15).onEnded{v in if SwipeCode.direction(dx:Double(v.translation.width),dy:Double(v.translation.height)) != nil {store.select(i,id:q.id);swipe(v.translation,q,a)}})
                }
            }
            if store.data.confidenceEnabled && (a.answers[q.id] != nil || blankReady) {
                let answered=a.answers[q.id] != nil
                HStack(spacing:4){ForEach([SwipeDir.left,.up,.right],id:\.self){dir in
                    let c=SwipeCode.code(dir,answered:answered)
                    Button{advance(c,q,a)}label:{VStack(spacing:4){Text((dir == .left ? "←":dir == .up ? "↑":"→")+" "+c.emoji).font(.subheadline);Text(c.label).font(.caption2.weight(.semibold)).minimumScaleFactor(0.7).lineLimit(1)}.frame(maxWidth:.infinity,minHeight:44).background(Color(uiColor:.tertiarySystemFill)).clipShape(RoundedRectangle(cornerRadius:12))}.buttonStyle(.plain).accessibilityLabel(c.label)
                }}
            } else { Text("Şık seç veya boş bırak; kaydırarak ilerle.").font(.caption2).foregroundColor(.secondary).frame(height:30) }
        }.padding(12).background(Color(uiColor:.secondarySystemGroupedBackground)).clipShape(RoundedRectangle(cornerRadius:20))
            .simultaneousGesture(DragGesture(minimumDistance:18).onEnded{v in if a.answers[q.id] != nil || blankReady {swipe(v.translation,q,a)}})
    }
    func gridView(_ a:ExamAttempt)->some View {
        NavigationView{ScrollView{LazyVGrid(columns:[GridItem(.adaptive(minimum:48))],spacing:10){ForEach(Array(a.kind.questions(in:store.bank).enumerated()),id:\.element.id){i,q in Button{store.navigate(i);grid=false}label:{VStack(spacing:3){Text("\(i+1)").font(.headline);Text(a.answers[q.id].map{letters[$0]} ?? "—").font(.caption)}.frame(maxWidth:.infinity,minHeight:48).foregroundColor(a.answers[q.id] != nil ? .white:.primary).background(a.answers[q.id] != nil ? brand:Color(uiColor:.tertiarySystemFill)).clipShape(RoundedRectangle(cornerRadius:12))}}}.padding()}.navigationTitle("Optik kağıt").toolbar{ToolbarItem(placement:.cancellationAction){Button("Kapat"){grid=false}};ToolbarItem(placement:.confirmationAction){Button("Bitir"){grid=false;finishPrompt=true}}}}
    }
}
struct LearningRow:View {
    let entry:LearningEntry
    let reason:String?
    var body:some View{HStack(alignment:.top,spacing:10){Image(systemName:entry.result == .wrong ? "xmark.circle.fill":entry.result == .blank ? "circle.dashed":"checkmark.circle.fill").foregroundColor(entry.result == .wrong ? .red:entry.result == .blank ? .orange:teal);VStack(alignment:.leading,spacing:4){Text(entry.question.prompt).font(.subheadline.weight(.medium)).foregroundColor(.primary).lineLimit(2);Text([entry.question.topic,entry.result.rawValue,entry.code?.label,reason].compactMap{$0}.joined(separator:" · ")).font(.caption2).foregroundColor(.secondary)};Spacer();Image(systemName:"chevron.right").font(.caption).foregroundColor(.secondary)}.padding(.vertical,8)}
}
struct ResultsView:View {
    let attempt:ExamAttempt
    let bank:[Question]
    @ObservedObject var store:StudyStore
    let onHome:()->Void
    @State private var selected:LearningEntry?
    @State private var filter="Tümü"
    var qs:[Question]{attempt.kind.questions(in:bank)}
    var stats:Stats{Stats(attempt,qs)}
    var body:some View {
        ScrollView{
            VStack(alignment:.leading,spacing:18){
                HStack{Button(action:onHome){Label("Ana sayfa",systemImage:"chevron.left")};Spacer();Text("Deneme sonucu").font(.headline)}
                VStack(alignment:.leading,spacing:12){
                    Text("Denemen tamamlandı").font(.title.bold())
                    Text(attempt.kind.title).font(.subheadline).foregroundColor(.secondary)
                    Text(String(format:"%.2f net",stats.net)).font(.system(size:40,weight:.heavy,design:.rounded)).foregroundColor(brand)
                    HStack{stat("Doğru",stats.correct,teal);stat("Yanlış",stats.wrong,.red);stat("Boş",stats.blank,.orange)}
                    Text("Net = doğru − yanlış / 4. Gerçek TYT puanı değildir.").font(.caption).foregroundColor(.secondary)
                }.panel()
                Text("Derslere göre").font(.title2.bold())
                VStack(spacing:12){ForEach(["Türkçe","Matematik","Sosyal Bilimler","Fen Bilimleri"],id:\.self){section in let sq=qs.filter{$0.section==section};if !sq.isEmpty{let s=Stats(attempt,sq);VStack(alignment:.leading,spacing:7){HStack{Text(section).font(.headline);Spacer();Text("\(s.correct) D · \(s.wrong) Y · \(s.blank) B").font(.caption).foregroundColor(.secondary)};GeometryReader{g in HStack(spacing:0){teal.frame(width:g.size.width*CGFloat(s.correct)/CGFloat(s.total));Color.red.frame(width:g.size.width*CGFloat(s.wrong)/CGFloat(s.total));Color.orange.opacity(0.7).frame(width:g.size.width*CGFloat(s.blank)/CGFloat(s.total))}}.frame(height:8).clipShape(Capsule())}}}}.panel()
                Text("Konu bazında yanlış ve boşlar").font(.title2.bold())
                let weak=qs.filter{attempt.status(for:$0) != .correct}
                VStack(alignment:.leading,spacing:10){if weak.isEmpty{Text("Yanlış ve boş soru yok.").foregroundColor(.secondary)};ForEach(Dictionary(grouping:weak,by:{$0.section+" · "+$0.topic}).keys.sorted(),id:\.self){key in let rows=weak.filter{$0.section+" · "+$0.topic==key};HStack{Text(key).font(.subheadline);Spacer();Text("\(rows.filter{attempt.status(for:$0) == .wrong}.count) Y / \(rows.filter{attempt.status(for:$0) == .blank}.count) B").font(.caption.bold()).foregroundColor(.secondary)}}}.panel()
                Text("Cevap anahtarı ve değerlendirme").font(.title2.bold())
                Picker("Filtre",selection:$filter){ForEach(["Tümü","Yanlış","Boş","Doğru"],id:\.self){Text($0).tag($0)}}.pickerStyle(.segmented)
                VStack(spacing:3){ForEach(Array(qs.enumerated()),id:\.element.id){i,q in let e=LearningEntry(attempt:attempt,question:q);if filter=="Tümü" || e.result.rawValue==filter{Button{selected=e}label:{HStack(alignment:.top){Text("\(i+1)").font(.caption.bold()).foregroundColor(.secondary).frame(width:24);LearningRow(entry:e,reason:store.data.errorReasons[q.id]);VStack{Text("Sen: "+(attempt.answers[q.id].map{letters[$0]} ?? "—")).font(.caption2);Text("Doğru: "+letters[q.answer]).font(.caption2.bold()).foregroundColor(teal)}}}.buttonStyle(.plain);Divider()}}}.panel()
                Button(action:onHome){Text("Ana sayfaya dön").font(.headline).frame(maxWidth:.infinity).padding(15).foregroundColor(.white).background(brand).clipShape(RoundedRectangle(cornerRadius:16))}
            }.padding(20).frame(maxWidth:780).frame(maxWidth:.infinity)
        }.background(Color(uiColor:.systemGroupedBackground)).sheet(item:$selected){e in DetailView(entry:e,store:store)}
    }
    func stat(_ title:String,_ n:Int,_ color:Color)->some View{VStack{Text("\(n)").font(.title2.bold()).foregroundColor(color);Text(title).font(.caption)}.frame(maxWidth:.infinity).padding(10).background(color.opacity(0.10)).clipShape(RoundedRectangle(cornerRadius:12))}
}
struct DetailView:View {
    let entry:LearningEntry
    @ObservedObject var store:StudyStore
    @Environment(\.dismiss) var dismiss
    @State private var chosenReason=""
    var q:Question{entry.question}
    var body:some View{
        NavigationView{ScrollView{VStack(alignment:.leading,spacing:16){
            Text(q.section+" · "+q.topic).font(.subheadline.bold()).foregroundColor(brand)
            Text(q.prompt).font(.title3.bold())
            ForEach(q.options.indices,id:\.self){i in HStack{Text(letters[i]+") "+q.options[i]).font(.body);Spacer();if i==q.answer{Image(systemName:"checkmark.circle.fill").foregroundColor(teal)}else if entry.attempt.answers[q.id]==i{Image(systemName:"xmark.circle.fill").foregroundColor(.red)}}.padding(12).background(i==q.answer ? teal.opacity(0.13):Color(uiColor:.tertiarySystemFill)).clipShape(RoundedRectangle(cornerRadius:12))}
            VStack(alignment:.leading,spacing:8){Text("Çözüm").font(.headline);Text(q.explanation);Text("Senin cevabın: "+(entry.attempt.answers[q.id].map{letters[$0]} ?? "Boş")+" · Doğru: "+letters[q.answer]).font(.subheadline);if let code=entry.code{Text(code.emoji+" "+code.label).font(.caption)}}.panel()
            if entry.result != .correct {
                VStack(alignment:.leading){Text("Hata nedeni").font(.headline);Picker("Neden",selection:$chosenReason){Text("Seçiniz").tag("");ForEach(reasons,id:\.self){Text($0).tag($0)}}.pickerStyle(.menu).onChange(of:chosenReason){r in if !r.isEmpty {store.reason(r,id:q.id)}}}.panel()
            }
            Button{store.understand(q.id);dismiss()}label:{Label("Anladım · arşivle",systemImage:"checkmark.circle").frame(maxWidth:.infinity).padding(13).foregroundColor(.white).background(brand).clipShape(RoundedRectangle(cornerRadius:12))}
            Text(warningText).font(.caption).foregroundColor(.secondary)
        }.padding(20)}.navigationTitle(entry.result.rawValue).navigationBarTitleDisplayMode(.inline).toolbar{ToolbarItem(placement:.cancellationAction){Button("Kapat"){dismiss()}}}}.onAppear{chosenReason=store.data.errorReasons[q.id] ?? ""}
    }
}
