import '../lesson/contract.dart';

const List<Question> sampleQuestions=[
  ('7 + 3 × 5 − 2 = ?', ['16','20','25','48','50'],1,'Önce 3 × 5 = 15. Ardından 7 + 15 − 2 = 20.'),
  ('36 ÷ 3 × 4 ile 36 ÷ (3 × 4) arasındaki fark kaçtır?', ['3','9','12','45','48'],3,'Soldan sağa 12 × 4 = 48. Parantezli ifade 36 ÷ 12 = 3. Fark 45.'),
  ('Bir sayıyı 5 ile çarpıp 8 ekleyince 53 oluyor. Sayı kaçtır?', ['7','8','9','10','11'],2,'53’ten önce 8 çıkar. Kalan 45’i 5’e böl.'),
  ('17 × 12 − 7 × 12 + 5 × 12 = 12 × t ise t kaçtır?', ['15','17','19','22','29'],0,'Ortak çarpan 12’yi ayır. t = 17 − 7 + 5 = 15.'),
  ('4 × (n + 3) ile 4 × n + 3 arasındaki fark kaçtır?', ['0','3','4','7','9'],4,'Parantezi açınca 4n + 12 olur. İkinci ifadeyi çıkarınca 12 − 3 = 9 kalır.')
];
