import { Question, SubjectId, SubjectInfo } from '../types';
import { PANCASILA_QUESTIONS, MATEMATIKA_QUESTIONS } from './bank_pancasila_matematika';
import { IPAS_QUESTIONS, BAHASA_INDONESIA_QUESTIONS } from './bank_ipas_bind';
import { BAHASA_JAWA_QUESTIONS, BAHASA_INGGRIS_QUESTIONS } from './bank_bjawa_binggris';
import { SENI_MUSIK_QUESTIONS, SENI_RUPA_QUESTIONS } from './bank_musik_rupa';
import { PENDIDIKAN_AGAMA_QUESTIONS, PJOK_QUESTIONS } from './bank_agama_pjok';

export const SUBJECTS: SubjectInfo[] = [
  {
    id: 'pancasila',
    name: 'Pendidikan Pancasila',
    shortName: 'Pancasila',
    studyTip: 'Pahami penerapan sila Pancasila, norma di masyarakat, dan sikap menghargai keberagaman.',
    kisiKisi: [
      'Sejarah perumusan, Hari Lahir Pancasila, dan makna simbol sila ke-1 hingga ke-5',
      'Penerapan nilai sila Pancasila di lingkungan rumah, sekolah, dan masyarakat',
      'Jenis norma (agama, kesusilaan, kesopanan, hukum) beserta contoh dan sanksinya',
      'Keseimbangan pelaksanaan hak, kewajiban, dan tanggung jawab anak',
      'Musyawarah mufakat, gotong royong, serta keberagaman suku dan budaya Nusantara',
    ],
  },
  {
    id: 'matematika',
    name: 'Matematika',
    shortName: 'Matematika',
    studyTip: 'Latih kembali operasi pecahan, perbandingan, keliling/luas bangun datar, dan KPK/FPB.',
    kisiKisi: [
      'Nilai tempat, pembulatan, bilangan prima, dan operasi hitung campuran bilangan cacah',
      'Operasi pecahan (penjumlahan, perkalian, pembagian), desimal, persen, dan perbandingan',
      'Menentukan KPK dan FPB dalam soal cerita kehidupan sehari-hari',
      'Keliling dan luas bangun datar (persegi, persegi panjang, segitiga, jajar genjang, trapesium, layang-layang)',
      'Volume kubus dan balok, kecepatan, debit, skala peta, serta mean, median, dan modus data',
    ],
  },
  {
    id: 'ipas',
    name: 'IPAS',
    shortName: 'IPAS',
    studyTip: 'Pelajari sifat cahaya dan bunyi, rantai makanan dalam ekosistem, serta kenampakan alam Indonesia.',
    kisiKisi: [
      'Sifat-sifat cahaya, bunyi, serta fungsi bagian mata dan telinga manusia',
      'Rantai makanan, peran produsen-konsumen-pengurai, dan simbiosis dalam ekosistem',
      'Magnet, perubahan wujud benda, perpindahan kalor, dan sumber energi listrik alternatif',
      'Sistem pernapasan dan pencernaan manusia serta tahapan masa pubertas',
      'Letak geografis Indonesia (maritim & agraris), pembagian waktu, siklus air, 3R, dan mitigasi bencana',
    ],
  },
  {
    id: 'bahasa_indonesia',
    name: 'Bahasa Indonesia',
    shortName: 'B. Indonesia',
    studyTip: 'Perkuat pemahaman tentang ide pokok paragraf, majas, imbuhan, dan kalimat fakta maupun opini.',
    kisiKisi: [
      'Menentukan ide pokok paragraf, meringkas bacaan, dan teknik membaca memindai (scanning)',
      'Mengidentifikasi majas (personifikasi, hiperbola, metafora) serta ungkapan/idiom',
      'Membedakan kalimat fakta dan opini, kalimat langsung dan tidak langsung, serta kalimat majemuk',
      'Penggunaan imbuhan (me-, pe-, -lah), kata depan di-, huruf kapital, tanda koma, dan kata baku',
      'Unsur intrinsik cerita, pantun (sampiran, isi, rima), teks prosedur, eksplanasi, surat, dan wawancara',
    ],
  },
  {
    id: 'bahasa_jawa',
    name: 'Bahasa Jawa',
    shortName: 'B. Jawa',
    studyTip: 'Pelajari unggah-ungguh basa (ngoko lan krama), tembang macapat, lan tegese paribasan.',
    kisiKisi: [
      'Unggah-ungguh basa Jawa (ngoko, krama lugu, lan krama inggil) ing pacelathon saben dina',
      'Tembang macapat (guru gatra, guru wilangan, guru lagu, lan watake tembang Kinanthi sarta Pocung)',
      'Aksara Jawa nglegena cacah 20 beserta sandhangan swara lan panyigeg wanda',
      'Paribasan, cangkriman, tembung dasanama, kosok balen, camboran, lan tembung entar',
      'Crita wayang Pandhawa, crita rakyat Jawa, arane anak kewan/kembang/godhong, lan gamelan',
    ],
  },
  {
    id: 'bahasa_inggris',
    name: 'Bahasa Inggris',
    shortName: 'B. Inggris',
    studyTip: 'Review kosakata rasa makanan, bagian tubuh, kalimat Present Continuous, dan jam dalam bahasa Inggris.',
    kisiKisi: [
      'Kosakata rasa makanan (sweet, sour, salty, spicy, bitter) dan takaran makanan/minuman',
      'Bagian tubuh beserta fungsinya serta keluhan kesehatan (toothache, fever, headache)',
      'Angka ribuan, harga barang (How much), waktu/jam (half past, a quarter past), hari, dan bulan',
      'Kalimat Simple Present Tense, Present Continuous Tense, modal can, dan comparative/superlative',
      'Kata tanya (Who, Where, What), preposisi tempat, benda di kelas, profesi, dan ungkapan sopan santun',
    ],
  },
  {
    id: 'seni_musik',
    name: 'Seni Musik',
    shortName: 'Seni Musik',
    studyTip: 'Pahami tangga nada diatonis mayor-minor, jenis alat musik ritmis dan melodis, serta tempo lagu.',
    kisiKisi: [
      'Pengelompokan alat musik ritmis, melodis, dan harmonis beserta cara memainkannya',
      'Tangga nada diatonis mayor, diatonis minor, dan pentatonis Nusantara (pelog & slendro)',
      'Tanda tempo (Largo, Andante, Allegro), tanda dinamika (forte & piano), dan tanda birama',
      'Membaca notasi angka, garis paranada, teknik pernapasan diafragma, artikulasi, dan intonasi',
      'Mengenal lagu wajib nasional, lagu daerah Nusantara, paduan suara unisono, ansambel, dan dirigen',
    ],
  },
  {
    id: 'seni_rupa',
    name: 'Seni Rupa',
    shortName: 'Seni Rupa',
    studyTip: 'Pelajari unsur seni rupa (garis, warna, tekstur), prinsip ritme, dan teknik simpul makrame/anyaman.',
    kisiKisi: [
      'Unsur seni rupa (titik, garis, warna primer/sekunder/panas-dingin, dan tekstur nyata/semu)',
      'Prinsip seni rupa meliputi ritme (irama), keseimbangan simetris, proporsi, dan perspektif',
      'Teknik menggambar dan melukis (sketsa, arsir, aquarel, plakat, ilustrasi, dan dekoratif)',
      'Karya seni rupa dua dimensi, tiga dimensi, serta seni rupa murni dan terapan',
      'Kerajinan simpul makrame, teknik anyaman, kolase, mozaik, montase, motif batik, dan daur ulang',
    ],
  },
  {
    id: 'pendidikan_agama',
    name: 'Pendidikan Agama',
    shortName: 'Agama',
    studyTip: 'Pahami nilai akhlak mulia, jujur, amanah, hidup rukun dalam perbedaan, serta peduli sesama.',
    kisiKisi: [
      'Perilaku jujur, amanah (dapat dipercaya), menepati janji, dan berani mengakui kesalahan',
      'Sikap berbakti kepada orang tua serta hormat dan patuh kepada guru',
      'Toleransi antarumat beragama, hidup rukun tanpa perundungan, dan menghargai perbedaan',
      'Akhlak mulia: ikhlas, rendah hati, pemaaf, sabar, dermawan, hidup sederhana, dan bersyukur',
      'Menjaga lisan, menjauhi sifat sombong dan iri dengki, peduli lingkungan, dan kerja keras berdoa',
    ],
  },
  {
    id: 'pjok',
    name: 'PJOK',
    shortName: 'PJOK',
    studyTip: 'Pelajari kombinasi gerak dasar lokomotor, nonlokomotor, manipulatif, serta menjaga kebugaran jasmani.',
    kisiKisi: [
      'Kombinasi gerak dasar lokomotor, nonlokomotor, dan manipulatif dalam permainan bola besar & kecil',
      'Teknik dasar sepak bola, bola voli, bola basket, kasti, bulu tangkis, dan tenis meja',
      'Atletik (start jongkok lari cepat, lari estafet, lompat jauh) serta sikap dasar pencak silat',
      'Senam lantai (guling depan di matras, keseimbangan), senam irama, serta pemanasan dan pendinginan',
      'Kebugaran jasmani (push up, sit up, lari zig-zag), renang, P3K luka ringan, gizi seimbang, dan 3M Plus',
    ],
  },
];

export const SUBJECT_MAP: Record<SubjectId, SubjectInfo> = SUBJECTS.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<SubjectId, SubjectInfo>
);

export const QUESTIONS: Question[] = [
  ...PANCASILA_QUESTIONS,
  ...MATEMATIKA_QUESTIONS,
  ...IPAS_QUESTIONS,
  ...BAHASA_INDONESIA_QUESTIONS,
  ...BAHASA_JAWA_QUESTIONS,
  ...BAHASA_INGGRIS_QUESTIONS,
  ...SENI_MUSIK_QUESTIONS,
  ...SENI_RUPA_QUESTIONS,
  ...PENDIDIKAN_AGAMA_QUESTIONS,
  ...PJOK_QUESTIONS,
];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildQuizQuestions(
  mode: 'simulasi_20' | 'simulasi_30' | 'per_mapel',
  subjectId?: SubjectId
): Question[] {
  if (mode === 'per_mapel' && subjectId) {
    // All 40 questions for the chosen subject
    return QUESTIONS.filter((q) => q.subjectId === subjectId);
  }

  const perSubjectCount = mode === 'simulasi_30' ? 3 : 2;
  const selected: Question[] = [];
  for (const subject of SUBJECTS) {
    const subjectQuestions = QUESTIONS.filter((q) => q.subjectId === subject.id);
    selected.push(...shuffleArray(subjectQuestions).slice(0, perSubjectCount));
  }
  return selected;
}
