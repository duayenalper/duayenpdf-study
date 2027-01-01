import 'package:flutter/material.dart';

const ink = Color(0xff153c35);
const quiet = Color(0xff536e67);
const leaf = Color(0xff10705a);
const mint = Color(0xffdef3e8);
const lime = Color(0xffd2f58b);
const paper = Color(0xfff5f7f2);
const peach = Color(0xffffe9d7);
const plum = Color(0xffebe6ff);
const violet = Color(0xff6646a8);
const orange = Color(0xffa54c24);

typedef GradeChoice = bool Function(int answer, int key);

class StudyPreview extends StatefulWidget {
  const StudyPreview({super.key,required this.workspace,required this.grade});
  final WidgetBuilder workspace;
  final GradeChoice grade;

  @override
  State<StudyPreview> createState()=>_StudyPreviewState();
}

Widget label(String value, [double size=15, Color color=ink, FontWeight weight=FontWeight.w600]) =>
  Text(value,style:TextStyle(fontSize:size,color:color,fontWeight:weight,height:1.26,letterSpacing:size>=24 ? -0.9 : -0.15));

Widget gap([double size=14])=>SizedBox(height:size,width:size);

Widget tile(Widget child,{Color color=Colors.white,double padding=18,VoidCallback? tap}){
  final box=Padding(padding:EdgeInsets.all(padding),child:child);
  return Material(color:color,borderRadius:BorderRadius.circular(23),clipBehavior:Clip.antiAlias,
    child:tap==null?box:InkWell(onTap:tap,child:box));
}

Widget action(String title,VoidCallback tap,{bool bright=false,IconData icon=Icons.arrow_forward_rounded})=>
  FilledButton(onPressed:tap,style:FilledButton.styleFrom(backgroundColor:bright?lime:leaf,
    foregroundColor:bright?ink:Colors.white,minimumSize:const Size(0,49),
    padding:const EdgeInsets.symmetric(vertical:12,horizontal:19),shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(16))),
    child:Row(mainAxisSize:MainAxisSize.min,children:[Flexible(child:Text(title,style:const TextStyle(fontWeight:FontWeight.w700,fontSize:15))),gap(9),Icon(icon,size:19)]));

Widget item(IconData icon,String title,String sub,VoidCallback tap,{Color bg=mint,Color fg=leaf,Widget? end}) =>
  tile(Row(children:[
    Container(width:43,height:43,decoration:BoxDecoration(color:bg,borderRadius:BorderRadius.circular(14)),child:Icon(icon,color:fg,size:23)),
    gap(12),Expanded(child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      label(title,15),gap(4),label(sub,13,quiet,FontWeight.w400)])),gap(5),
    end??const Icon(Icons.chevron_right_rounded,color:quiet,size:21)
  ]),padding:15,tap:tap);

Widget heading(String text,{String? link,VoidCallback? tap})=>Padding(
  padding:const EdgeInsets.only(top:20,bottom:12),
  child:Row(children:[Expanded(child:label(text,20,ink,FontWeight.w800)),
    if(link!=null) TextButton(onPressed:tap,child:Text(link,style:const TextStyle(color:leaf,fontWeight:FontWeight.w700)))]));

Widget meter(double value,{bool dark=false})=>LinearProgressIndicator(value:value,
  minHeight:7,borderRadius:BorderRadius.circular(10),backgroundColor:dark?const Color(0xff406b5c):mint,color:dark?lime:leaf);

class _StudyPreviewState extends State<StudyPreview> {
  static const tabs=['Bugün','Dersler','Çöz','Plan','Gelişim'];
  static const symbols=[Icons.home_rounded,Icons.auto_stories_rounded,Icons.edit_rounded,Icons.calendar_today_rounded,Icons.insights_rounded];
  static const days=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
  static const topics=['İşlem önceliği','Tam sayılar','Bölünebilme','Sayı problemleri','Oran ve orantı','Karma test','Haftalık tekrar'];
  int tab=0;
  int day=DateTime.now().weekday-1;
  final answers=<int,int>{};
  final bookmarks=<int>{};
  final scroll=ScrollController();
  @override
  void dispose(){scroll.dispose();super.dispose();}
  void select(int i){
    if(scroll.hasClients){scroll.jumpTo(0);}
    setState(()=>tab=i);
  }
  void push(Widget page)=>Navigator.of(context).push(MaterialPageRoute<void>(builder:(_)=>page));
  void workspace()=>Navigator.of(context).push(MaterialPageRoute<void>(builder:widget.workspace));
  void sheet(String title,List<Widget> children){
    showModalBottomSheet<void>(context:context,backgroundColor:paper,showDragHandle:true,useSafeArea:true,isScrollControlled:true,
      builder:(ctx)=>SafeArea(top:false,child:SingleChildScrollView(padding:const EdgeInsets.fromLTRB(20,0,20,26),
        child:Column(mainAxisSize:MainAxisSize.min,crossAxisAlignment:CrossAxisAlignment.stretch,children:[
          label(title,24,ink,FontWeight.w800),gap(),...children]))));
  }
  void info(String title,String detail)=>sheet(title,[label(detail,16,quiet,FontWeight.w400),gap(),
    action('Anladım',()=>Navigator.pop(context),icon:Icons.check_rounded)]);
  void original()=>sheet('Mevcut Study çalışma alanı',[
    label('Kayıtlı çalışmalarına, PDF ve ZIP dosyalarına, Kitaplık, koç ve yedek araçlarına buradan ulaşabilirsin. Önizlemedeki cevaplar bu alana aktarılmaz.',15,quiet,FontWeight.w400),
    gap(),action('Çalışma alanını aç',(){Navigator.pop(context);workspace();})]);
  void profile()=>sheet('Profil ve ayarlar',[
    item(Icons.school_outlined,'KPSS Lisans','Matematik · günde 40 dk',()=>info('Çalışma hedefi','Önizlemede KPSS Lisans seçili. Gerçek hedefini mevcut Study alanından değiştirebilirsin.')),
    gap(10),item(Icons.auto_awesome_rounded,'Yapay zekâ asistanım','İsteğe bağlı · bağlı değil',()=>info('Asistan bağlantısı','Bu sürüm kayıtlı ipuçlarını kullanır. Hesap bağlantısı ve model seçimi bu tasarımda örnektir. Hiçbir soru dışarı gönderilmez.'),bg:plum,fg:violet),
    gap(10),item(Icons.folder_open_rounded,'Mevcut Study’yi aç','Gerçek kayıtlar, koç ve yedekler',(){Navigator.pop(context);workspace();}),
    gap(),label('Tasarım önizlemesi • Plan ve istatistikler örnektir. Deneme cevapları uygulama kapanınca silinir.',13,quiet)
  ]);

  void lesson([int index=0]){
    push(LessonView(initial:index,answers:answers,bookmarks:bookmarks,grade:widget.grade,
      onUpdate:(){if(mounted)setState((){});}));
  }
  void coach()=>sheet('Çalışma koçun',[
    label('Örnek öneri • Çevrimdışı',13,violet),gap(),
    label(answers.isEmpty?'Bugün işlem sırasına odaklan. Önce kısa örneği incele, ardından beş soruyu çöz.':
      'Şu ana kadar ${answers.length} soruya yanıt verdin. ${missed.isEmpty?'Sıradaki örnekle devam et.':'Önce yanlış yaptığın ilk sorunun çözümünü incele.'}',17),
    gap(),action(missed.isEmpty?'Dersi aç':'Yanlışımı incele',(){Navigator.pop(context);lesson(missed.isEmpty?resume:missed.first);})]);

  int get resume {
    for(int i=0;i<questions.length;i++){
      if(!answers.containsKey(i)){return i;}
    }
    return 0;
  }
  List<int> get missed=>answers.keys.where((i)=>!widget.grade(answers[i]!,questions[i].$3)).toList();
  void notebook(){
    final ids={...missed,...bookmarks};
    sheet('Defterim',[
      if(ids.isEmpty) label('Yanlışların ve işaretlediğin sorular burada görünecek.',16,quiet),
      for(final i in ids)...[item(Icons.bookmark_rounded,'Soru ${i+1}',questions[i].$1,(){Navigator.pop(context);lesson(i);}),gap(9)],
      action('Derse dön',(){Navigator.pop(context);lesson(resume);})]);
  }
  void browser()=>sheet('Kaynak tarayıcısı',[
    tile(Row(children:[const Icon(Icons.search,color:quiet),gap(8),Expanded(child:label('İşlem önceliği',15,quiet))])),
    heading('Örnek kaynaklar'),
    item(Icons.play_circle_outline,'İşlem önceliği','Video • Şenol Hoca',()=>info('Ders videosu','Oynatıcı bağlantısı sonraki adımda açılacak. Kısa konu anlatımı ve alıştırmalar şimdi kullanılabilir.'),bg:peach,fg:orange),
    gap(10),item(Icons.menu_book_rounded,'Sayılar ve temel kavramlar','Duayen • K01',(){Navigator.pop(context);lesson(resume);}),
    gap(),label('Arama ve dış bağlantılar tasarım önizlemesidir.',13,quiet)]);
  Widget hero()=>tile(Stack(children:[
    const Positioned(right:0,bottom:0,top:0,child:SizedBox(width:145,child:CustomPaint(painter:_Vista()))),
    Padding(padding:const EdgeInsets.fromLTRB(20,21,15,20),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      label('MATEMATİK   /   K01',11,lime,FontWeight.w800),gap(12),
      label('İşlem önceliği',25,Colors.white,FontWeight.w800),gap(7),
      label('Kısa anlatım  ·  5 soru',14,const Color(0xffddede3)),gap(22),
      action(answers.isEmpty?'Derse başla':answers.length==5?'Sonucu incele':'Devam et',()=>lesson(resume),bright:true)
    ]))
  ]),color:ink,padding:0);
  List<Widget> today()=>[
    Row(children:[Expanded(child:label('Bugün',32,ink,FontWeight.w800)),
      IconButton.filledTonal(tooltip:'Çalışma koçun',onPressed:coach,icon:const Icon(Icons.auto_awesome_rounded,color:leaf))]),
    gap(),hero(),gap(),
    tile(Column(children:[
      Row(children:[const Icon(Icons.track_changes_rounded,color:leaf,size:19),gap(8),Expanded(child:label('Günlük hedef')),label('25 / 40 dk',14,leaf)]),
      gap(12),meter(25/40)
    ])),
    heading('Sıradaki çalışmalar',link:'Planım',tap:()=>select(3)),
    item(Icons.replay_rounded,'Yanlışlarını tekrar et','Defterim · ${missed.length} soru',notebook,bg:peach,fg:orange),
    gap(10),item(Icons.menu_book_rounded,'Tam sayılar','Matematik · 15 dk',()=>topic(1),bg:plum,fg:violet),
    gap(12),item(Icons.folder_open_rounded,'Mevcut Study’yi aç','Kitaplık, PDF, plan ve kayıtlar',workspace)
  ];
  void topic(int i){
    if(i==0){lesson(resume);return;}
    sheet(topics[i],[
      label('Plan önizlemesi · Matematik',13,leaf),gap(),
      for(final t in ['01   Konu anlatımı','02   Örnek soru','03   Kısa test'])...[
        tile(label(t)),gap(10)],
      label('Bu konunun içeriği henüz bağlı değil. İşlem önceliği dersi hazır.',14,quiet),
      gap(),action('Hazır dersi aç',(){Navigator.pop(context);lesson(resume);})]);
  }
  List<Widget> courses()=>[
    label('Dersler',32,ink,FontWeight.w800),gap(),
    item(Icons.travel_explore_rounded,'Kaynak tarayıcısı','Video, PDF ve ders kaynakları',browser),
    heading('KPSS Matematik'),
    hero(),heading('Konu sırası'),
    for(int i=1;i<5;i++)...[
      item(Icons.auto_stories_outlined,topics[i],'Ders ${i+1} · Önizleme',()=>topic(i)),gap(10)],
    item(Icons.folder_open_rounded,'Kitaplığım','Mevcut Study alanını aç',workspace)
  ];
  List<Widget> desk()=>[
    label('Çöz',32,ink,FontWeight.w800),gap(),hero(),
    heading('Kendi kaynağın'),
    item(Icons.picture_as_pdf_outlined,'PDF veya ZIP aç','Study çalışma alanına geç',original,bg:peach,fg:orange),gap(10),
    item(Icons.collections_bookmark_outlined,'Kitaplık','Kayıtlı belgeler ve fasiküller',original),gap(10),
    item(Icons.public_rounded,'İnternetten kaynak ekle','Tarayıcı önizlemesi',browser,bg:plum,fg:violet),
    heading('Kişisel çalışmalar'),
    item(Icons.bookmark_border_rounded,'Defterim','${bookmarks.length} kayıt · ${missed.length} yanlış',notebook)
  ];
  List<Widget> plan(){
    final now=DateTime.now();
    final start=DateTime(now.year,now.month,now.day-now.weekday+1);
    return [label('Haftalık plan',30,ink,FontWeight.w800),gap(20),
      Row(children:[for(int i=0;i<7;i++) Expanded(child:Padding(padding:const EdgeInsets.symmetric(horizontal:1.5),child:
        tile(Column(children:[label(days[i],11,i==day?lime:quiet),gap(9),label('${DateTime(start.year,start.month,start.day+i).day}',16,i==day?Colors.white:ink)]),
          padding:5,color:i==day?ink:Colors.white,tap:()=>setState(()=>day=i))))]),
      gap(18),tile(Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
        label('GÜNÜN ODAĞI   /   40 DK',11,leaf),gap(10),label(topics[day],22),gap(),
        action(day==0?'Derse başla':'Dersi incele',()=>topic(day))
      ]),color:mint),
      heading('Çalışma sırası'),
      item(Icons.slow_motion_video_rounded,'Konu anlatımı','15 dk',()=>topic(day)),gap(10),
      item(Icons.edit_rounded,'Uygulama testi','15 dk',()=>topic(day)),gap(10),
      item(Icons.replay_rounded,'Yanlışları incele','10 dk',notebook,bg:peach,fg:orange),
      gap(12),item(Icons.auto_awesome,'Program önerisi','Örnek koç görüşü',coach,bg:plum,fg:violet)];
  }
  List<Widget> progress()=>[
    label('Gelişim',32,ink,FontWeight.w800),gap(),
    tile(Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      label('SON 7 GÜN   /   ÖRNEK',11,quiet),gap(6),label('3 sa 15 dk',29),gap(18),
      Row(crossAxisAlignment:CrossAxisAlignment.end,children:[
        for(int i=0;i<7;i++) Expanded(child:Column(children:[
          Container(height:[28.0,60.0,40.0,90.0,70.0,52.0,50.0][i],width:20,decoration:BoxDecoration(color:i==3?leaf:const Color(0xffb5ddc4),borderRadius:BorderRadius.circular(8))),
          gap(8),label(days[i],11,quiet)]))
      ])])),
    heading('Bu oturum'),
    item(Icons.check_circle_outline,'${answers.length-missed.length} doğru · ${missed.length} yanlış','İşlem önceliği · ${5-answers.length} boş',()=>lesson(resume)),gap(10),
    item(Icons.bookmark_outline,'Defterim','${bookmarks.length} işaretli soru',notebook,bg:peach,fg:orange),gap(10),
    item(Icons.auto_awesome,'Koçun ne öneriyor?','Yanıtlarına göre incele',coach,bg:plum,fg:violet)
  ];
  @override
  Widget build(BuildContext context){
    final content=[today,courses,desk,plan,progress][tab]();
    return Scaffold(backgroundColor:paper,body:SafeArea(bottom:false,child:Center(child:ConstrainedBox(constraints:const BoxConstraints(maxWidth:700),
      child:Column(children:[
        Padding(padding:const EdgeInsets.symmetric(horizontal:17,vertical:6),child:Row(children:[
          Expanded(child:TextButton(onPressed:profile,style:TextButton.styleFrom(alignment:Alignment.centerLeft,padding:EdgeInsets.zero),
            child:label('KPSS Lisans  ▾',15))),
          TextButton(onPressed:original,child:label('Önizleme',12,leaf)),
          IconButton(tooltip:'Profil',onPressed:profile,icon:const CircleAvatar(backgroundColor:mint,radius:17,child:Icon(Icons.person_outline_rounded,color:ink,size:21)))
        ])),
        Expanded(child:ListView(controller:scroll,padding:const EdgeInsets.fromLTRB(18,5,18,26),children:content))
      ])))),
      bottomNavigationBar:NavigationBar(height:69,selectedIndex:tab,onDestinationSelected:select,
        indicatorColor:mint,backgroundColor:Colors.white,surfaceTintColor:Colors.transparent,
        destinations:[for(int i=0;i<5;i++)NavigationDestination(icon:Icon(symbols[i],color:i==tab?leaf:quiet),label:tabs[i])]));
  }
}

const questions=[
  ('7 + 3 × 5 − 2 = ?', ['16','20','25','48','50'],1,'Önce 3 × 5 = 15. Ardından 7 + 15 − 2 = 20.'),
  ('36 ÷ 3 × 4 ile 36 ÷ (3 × 4) arasındaki fark kaçtır?', ['3','9','12','45','48'],3,'Soldan sağa 12 × 4 = 48. Parantezli ifade 36 ÷ 12 = 3. Fark 45.'),
  ('Bir sayıyı 5 ile çarpıp 8 ekleyince 53 oluyor. Sayı kaçtır?', ['7','8','9','10','11'],2,'53’ten önce 8 çıkar. Kalan 45’i 5’e böl.'),
  ('17 × 12 − 7 × 12 + 5 × 12 = 12 × t ise t kaçtır?', ['15','17','19','22','29'],0,'Ortak çarpan 12’yi ayır. t = 17 − 7 + 5 = 15.'),
  ('4 × (n + 3) ile 4 × n + 3 arasındaki fark kaçtır?', ['0','3','4','7','9'],4,'Parantezi açınca 4n + 12 olur. İkinci ifadeyi çıkarınca 12 − 3 = 9 kalır.')
];

class LessonView extends StatefulWidget {
  const LessonView({super.key,required this.initial,required this.answers,required this.bookmarks,required this.grade,required this.onUpdate});
  final int initial;
  final Map<int,int> answers;
  final Set<int> bookmarks;
  final GradeChoice grade;
  final VoidCallback onUpdate;
  @override
  State<LessonView> createState()=>_LessonViewState();
}
class _LessonViewState extends State<LessonView>{
  late int current=widget.initial;
  int step=0;
  bool summary=false;
  static const examples=['18 ÷ 3 × 2','6 × 2','12'];
  final scroll=ScrollController();
  @override
  void dispose(){scroll.dispose();super.dispose();}
  void move(int i){
    scroll.jumpTo(0);
    setState((){summary=i==questions.length;if(!summary){current=i;}});
  }
  Widget result(){
    final wrong=widget.answers.keys.where((i)=>!widget.grade(widget.answers[i]!,questions[i].$3)).toList();
    final empty=List.generate(questions.length,(i)=>i).where((i)=>!widget.answers.containsKey(i));
    return Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      tile(Column(children:[const Icon(Icons.task_alt_rounded,size:50,color:lime),gap(),
        label('Ders özeti',25,Colors.white),gap(),
        label('${widget.answers.length-wrong.length} doğru · ${wrong.length} yanlış · ${empty.length} boş',16,lime)]),color:ink),
      heading('İncele'),
      for(int i=0;i<questions.length;i++)...[
        item(Icons.edit_outlined,'Soru ${i+1}',empty.contains(i)?'Boş':wrong.contains(i)?'Yanlış':'Doğru',()=>move(i),bg:wrong.contains(i)?peach:mint),
        gap(8)],
      action('Çalışmaya dön',()=>Navigator.pop(context))]);
  }
  @override
  Widget build(BuildContext context){
    final q=questions[current];
    final answer=widget.answers[current];
    final correct=answer!=null && widget.grade(answer,q.$3);
    final marked=widget.bookmarks.contains(current);
    return Scaffold(backgroundColor:paper,appBar:AppBar(title:label('İşlem önceliği',18),backgroundColor:paper,
      actions:[if(!summary) IconButton(tooltip:'Defterime ekle',onPressed:(){
        setState((){if(marked){widget.bookmarks.remove(current);}else{widget.bookmarks.add(current);}});
        widget.onUpdate();
      },icon:Icon(marked?Icons.bookmark:Icons.bookmark_border,color:leaf))]),
      body:SafeArea(child:Center(child:ConstrainedBox(constraints:const BoxConstraints(maxWidth:680),
        child:ListView(controller:scroll,padding:const EdgeInsets.fromLTRB(18,10,18,30),children:[
          if(summary)result() else ...[
            tile(Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
              label('KISA ANLATIM   /   ${step+1} • 3',11,lime),
              gap(),Center(child:label(examples[step],32,Colors.white,FontWeight.w800)),gap(),
              label(['Çarpma ve bölme eşit önceliklidir.','Soldan sağa ilerle. İlk işlem 18 ÷ 3.','Son adımda 6 ile 2’yi çarp.'][step],14,Colors.white),
              gap(),action(step==2?'Yeniden göster':'Sonraki adım',()=>setState(()=>step=(step+1)%3),bright:true,icon:step==2?Icons.replay:Icons.play_arrow_rounded)
            ]),color:ink),
            heading('Soru ${current+1} / 5',link:'Özet',tap:()=>move(questions.length)),
            meter((current+1)/questions.length),gap(),
            tile(Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
              label(q.$1,21,ink,FontWeight.w700),gap(20),
              Wrap(spacing:8,runSpacing:9,children:[for(int i=0;i<5;i++)
                Semantics(selected:answer==i,button:true,child:tile(SizedBox(width:46,child:Column(children:[
                  gap(8),label('ABCDE'[i],12,answer==i?Colors.white:quiet),gap(3),label(q.$2[i],17,answer==i?Colors.white:ink),gap(8)])),
                  padding:0,color:answer==i?(correct?leaf:orange):answer!=null&&i==q.$3?mint:paper,
                  tap:answer!=null?null:(){setState(()=>widget.answers[current]=i);widget.onUpdate();}))]),
              if(answer!=null)...[gap(),label(correct?'Doğru!':'Doğru yanıt: ${q.$2[q.$3]}',16,correct?leaf:orange),gap(6),label(q.$4,15,quiet)],
              gap(),action(current==4?'Sonucu gör':answer==null?'Boş bırak ve geç':'Sonraki soru',()=>move(current+1))
            ])),
            if(current>0)TextButton(onPressed:()=>move(current-1),child:const Text('Önceki soru')),
            gap(),label('Önizleme • Cevaplar bu oturumda saklanır.',12,quiet)
          ]
        ])))));
  }
}

class _Vista extends CustomPainter{
  const _Vista();
  @override
  void paint(Canvas canvas,Size size){
    final w=size.width,h=size.height;
    final brush=Paint();
    void shape(List<Offset> points,int color){
      canvas.drawPath(Path()..addPolygon(points,true),brush..color=Color(color));
    }
    canvas.drawCircle(Offset(w*.78,h*.32),26,brush..color=const Color(0xffffbc7d));
    shape([Offset(0,h),Offset(w*.58,h*.44),Offset(w*.8,h*.61),Offset(w,h*.4),Offset(w,h)],0xff3b806d);
    shape([Offset(w*.2,h),Offset(w*.72,h*.54),Offset(w,h*.73),Offset(w,h)],0xff8ec59d);
    shape([Offset(w*.22,h),Offset(w,h*.72),Offset(w,h)],0xff286455);
    for(final point in [const Offset(90,27),const Offset(132,48),const Offset(58,38)]){
      canvas.drawCircle(point,1.6,brush..color=lime);
    }
    final road=Path()..moveTo(w*.78,h)..cubicTo(w*.45,h*.9,w*1.15,h*.88,w*.76,h*.73);
    canvas.drawPath(road,Paint()..style=PaintingStyle.stroke..strokeWidth=4..color=lime);
  }
  @override
  bool shouldRepaint(_Vista oldDelegate)=>false;
}
