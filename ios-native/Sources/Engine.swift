import Foundation

struct Question: Codable, Identifiable, Equatable {
    let id: Int
    let section, topic, prompt: String
    let options: [String]
    let answer: Int
    let explanation: String
}
enum ExamKind: String, CaseIterable, Codable, Identifiable {
    case full, turkish, math, social, science
    var id: String { rawValue }
    var title: String { switch self {case .full:return "TYT denemesine başla";case .turkish:return "Türkçe denemesi çöz";case .math:return "Matematik denemesi çöz";case .social:return "Sosyal bilimler denemesi çöz";case .science:return "Fen bilimleri denemesi çöz"} }
    var section: String? { switch self {case .full:return nil;case .turkish:return "Türkçe";case .math:return "Matematik";case .social:return "Sosyal Bilimler";case .science:return "Fen Bilimleri"} }
    var minutes: Int { switch self {case .full:return 165;case .turkish,.math:return 50;case .social,.science:return 25} }
    var count: Int { switch self {case .full:return 120;case .turkish,.math:return 40;case .social,.science:return 20} }
    var symbol: String { switch self {case .full:return "doc.text.fill";case .turkish:return "text.book.closed";case .math:return "function";case .social:return "globe.europe.africa";case .science:return "atom"} }
    func questions(in bank:[Question])->[Question] { guard let section=section else { return bank }; return bank.filter{$0.section == section} }
}
enum Confidence: String, Codable, CaseIterable {
    case sure, unsure, guess, time, unknown, skip
    var label:String { switch self {case .sure:return "Eminim";case .unsure:return "Kararsızım";case .guess:return "Tahmin ettim";case .time:return "Zaman yetmedi";case .unknown:return "Bilmiyorum";case .skip:return "Atladım"} }
    var emoji:String { switch self {case .sure:return "✅";case .unsure:return "🤔";case .guess:return "🎲";case .time:return "⏳";case .unknown:return "❓";case .skip:return "⏭"} }
}
enum SwipeDir: Hashable { case left, up, right }
enum SwipeCode {
    // Faithful Swift port of src/swipeCode.ts in duayenpdf-study, commit 34be10e.
    static let blankHint:TimeInterval=60
    static func direction(dx:Double,dy:Double,threshold:Double=48)->SwipeDir? {
        let ax=abs(dx),ay=abs(dy)
        if max(ax,ay)<threshold { return nil }
        if dy<0 && ay>=ax*sqrt(3.0) {return .up}
        if ax>=ay || dy<0 {return dx>0 ? .right:.left}
        return nil
    }
    static func code(_ dir:SwipeDir,answered:Bool)->Confidence {
        switch dir {case .up:return .unsure;case .left:return answered ? .guess:.unknown;case .right:return answered ? .sure:.time}
    }
}
struct Point: Codable, Equatable { var x,y:Double }
struct ExamAttempt: Codable, Identifiable, Equatable {
    let id:UUID
    let kind:ExamKind
    let started:Date
    let deadline:Date
    var index:Int=0
    var answers:[Int:Int]=[:]
    var confidence:[Int:Confidence]=[:]
    var ink:[Int:[[Point]]]=[:]
    var finished:Date?
    init(kind:ExamKind,now:Date=Date()) {
        self.id=UUID(); self.kind=kind; self.started=now; self.deadline=now.addingTimeInterval(Double(kind.minutes*60))
    }
    func remaining(now:Date=Date())->Int { max(0,Int(ceil(deadline.timeIntervalSince(now)))) }
    func status(for q:Question)->Outcome { guard let a=answers[q.id] else{return .blank};return a==q.answer ? .correct:.wrong }
    mutating func select(_ answer:Int?,for q:Question) { if let answer=answer, (0..<5).contains(answer) { answers[q.id]=answer } else { answers[q.id]=nil };confidence[q.id]=nil }
    mutating func classify(_ q:Question,as code:Confidence) { confidence[q.id]=code }
    mutating func finish(now:Date=Date()) { if finished == nil { finished=min(now,deadline) } }
}
enum Outcome:String,CaseIterable {case correct="Doğru",wrong="Yanlış",blank="Boş"}
struct Stats:Equatable {
    var correct=0,wrong=0,blank=0
    var total:Int {correct+wrong+blank}
    var net:Double {Double(correct)-Double(wrong)/4}
    init(_ attempt:ExamAttempt,_ questions:[Question]) {
        for q in questions { switch attempt.status(for:q) {case .correct:correct+=1;case .wrong:wrong+=1;case .blank:blank+=1} }
    }
}
struct LearningEntry:Identifiable {
    let attempt:ExamAttempt
    let question:Question
    var id:Int { question.id }
    var result:Outcome { attempt.status(for:question) }
    var code:Confidence? {attempt.confidence[question.id]}
}
struct StudyData:Codable {
    var active:ExamAttempt?
    var history:[ExamAttempt]=[]
    var understood:Set<Int>=[]
    var errorReasons:[Int:String]=[:]
    var acknowledged=false
    var night=false
    var confidenceEnabled=true
    mutating func complete(now:Date=Date())->ExamAttempt? {
        guard var a=active else{return nil};a.finish(now:now)
        if !history.contains(where:{$0.id==a.id}) { history.insert(a,at:0) }
        active=nil
        return a
    }
    func latest(bank:[Question])->[LearningEntry] {
        var seen=Set<Int>()
        return history.sorted{($0.finished ?? .distantPast)>($1.finished ?? .distantPast)}.flatMap{ a in a.kind.questions(in:bank).compactMap{q in guard seen.insert(q.id).inserted else{return nil};return LearningEntry(attempt:a,question:q)} }
    }
    func weak(bank:[Question])->[LearningEntry] {latest(bank:bank).filter{ e in !understood.contains(e.id) && (e.result != .correct || e.code == .guess || e.code == .unsure)} }
}
enum Bank {
    static func load(data:Data)throws->[Question] {
        let bank=try JSONDecoder().decode([Question].self,from:data)
        guard bank.count==120, Set(bank.map(\.id)).count==120, Set(bank.map(\.prompt)).count==120,
            bank.allSatisfy({$0.options.count==5 && Set($0.options).count==5 && (0..<5).contains($0.answer) && !$0.explanation.isEmpty}),
            ExamKind.allCases.allSatisfy({$0.questions(in:bank).count==$0.count}) else {
            throw NSError(domain:"StudyBank",code:1,userInfo:[NSLocalizedDescriptionKey:"Soru bankası doğrulanamadı."])
        }
        return bank
    }
}
