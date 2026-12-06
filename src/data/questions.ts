import { Question, SubjectId, SubjectInfo } from '../types';
import { PANCASILA_QUESTIONS, MATEMATIKA_QUESTIONS } from './bank_pancasila_matematika';
import { IPAS_QUESTIONS, BAHASA_INDONESIA_QUESTIONS } from './bank_ipas_bind';
import { BAHASA_JAWA_QUESTIONS, BAHASA_INGGRIS_QUESTIONS } from './bank_bjawa_binggris';
import { SENI_MUSIK_QUESTIONS, SENI_RUPA_QUESTIONS } from './bank_musik_rupa';
import { PENDIDIKAN_AGAMA_QUESTIONS, PJOK_QUESTIONS } from './bank_agama_pjok';
import { MIXED_TYPE_QUESTIONS } from './bank_mixed_types';

export const SUBJECTS: SubjectInfo[] = [
  {
    id: 'pancasila',
    name: 'Pendidikan Pancasila',
    shortName: 'Pancasila',
    studyTip: 'Pelajari sejarah perumusan Pancasila, keteladanan pendiri bangsa, penerapan sila, macam-macam norma, hak-kewajiban, dan musyawarah mufakat.',
    kisiKisi: [
      'Kronologi sejarah perumusan dan pengesahan Pancasila: tujuan dan sidang BPUPKI, tokoh-tokoh perumus dasar negara, peran Panitia Sembilan (Piagam Jakarta), serta peran dan kepemimpinan PPKI dalam pengesahan Pancasila dan UUD 1945',
      'Meneladani sikap dan karakter para tokoh pendiri bangsa serta memahami fungsi dan kedudukan Pancasila',
      'Lambang, nilai dasar, dan penerapan sila ke-1 sampai ke-5 Pancasila di lingkungan keluarga, sekolah, dan masyarakat (termasuk gotong royong, sikap nasionalisme, dan peran Pancasila dalam menyikapi keberagaman)',
      'Pengertian, macam-macam norma (agama, kesusilaan, kesopanan, hukum), sumber, sanksi, serta analisis studi kasus pelanggaran norma di sekolah',
      'Pengertian dan keseimbangan pelaksanaan hak dan kewajiban di rumah, sekolah, dan masyarakat',
      'Etika, sikap terpuji, dan penerapan musyawarah mufakat dalam menyelesaikan perbedaan pendapat serta melaksanakan keputusan bersama',
    ],
  },
  {
    id: 'matematika',
    name: 'Matematika',
    shortName: 'Matematika',
    studyTip: 'Pelajari bilangan cacah sampai 100.000, operasi hitung & uang, KPK dan FPB, pecahan, serta keliling dan luas bangun datar.',
    kisiKisi: [
      'Membaca, menulis lambang bilangan, menentukan nilai tempat, membandingkan, dan mengurutkan bilangan cacah sampai 100.000',
      'Memecahkan masalah yang berkaitan dengan uang serta melakukan operasi hitung penjumlahan, pengurangan, perkalian, dan pembagian bilangan cacah sampai 100.000',
      'Menyelesaikan masalah sehari-hari yang berkaitan dengan KPK dan FPB',
      'Membandingkan dua pecahan, mengurutkan pecahan biasa dari yang terkecil ke terbesar, serta melakukan operasi penjumlahan dan pengurangan pecahan',
      'Menentukan keliling persegi panjang, panjang sisi persegi dari keliling/luasnya, luas bangun datar persegi, dan luas bangun datar segitiga',
    ],
  },
  {
    id: 'ipas',
    name: 'IPAS',
    shortName: 'IPAS',
    studyTip: 'Pelajari letak geografis Indonesia, kegiatan ekonomi, ekosistem, energi alternatif, dan mitigasi perubahan iklim.',
    kisiKisi: [
      'Letak dan kondisi geografis Indonesia: Posisi Indonesia di antara dua benua dan dua samudra, karakteristik negara kepulauan, membaca peta, menghitung jarak sebenarnya berdasarkan skala peta, serta pengaruh kondisi geografis terhadap kehidupan masyarakat',
      'Kegiatan ekonomi masyarakat: Pengertian dan contoh kegiatan produksi, distribusi, dan konsumsi; pelaku ekonomi (produsen dan konsumen); pengolahan hasil ekonomi untuk nilai tambah produk; serta solusi permasalahan hasil pertanian',
      'Ekosistem dan hubungan antarkomponennya: Identifikasi komponen biotik dan abiotik, simbiosis mutualisme, rantai makanan dan perubahan populasi, kebutuhan tumbuhan, pengaruh faktor abiotik (tanah dan air), serta dampak aktivitas manusia (penggunaan pestisida berlebihan) terhadap keseimbangan ekosistem',
      'Penghematan energi, energi alternatif, dan mitigasi perubahan iklim: Sumber energi terbarukan (matahari, angin, air), perilaku hemat energi di rumah dan sekolah, pemanfaatan energi alternatif (kincir angin, pembangkit listrik tenaga air, energi surya), serta upaya mengurangi emisi gas rumah kaca sebagai mitigasi perubahan iklim',
    ],
  },
  {
    id: 'bahasa_indonesia',
    name: 'Bahasa Indonesia',
    shortName: 'B. Indonesia',
    studyTip: 'Pelajari karakter tokoh, kata sifat & berimbuhan pe-, hubungan sebab-akibat, manfaat membaca, profesi buku, fiksi-nonfiksi, ulasan, hobi, dan teks prosedur.',
    kisiKisi: [
      'Mengenali karakter atau sifat utama tokoh dalam teks deskripsi serta membandingkan persamaan dan perbedaan sifat dua tokoh',
      'Mencari dan menerapkan makna kata sifat serta kata berimbuhan pe- berdasarkan KBBI dalam kalimat',
      'Menganalisis hubungan sebab-akibat sifat unik seseorang dan merumuskan solusi sikap saling menghargai perbedaan',
      'Menyimpulkan dampak positif dan manfaat kebiasaan membaca buku bagi kehidupan',
      'Mengidentifikasi peran profesi kreatif di balik pembuatan dan penerbitan buku (penulis, ilustrator, editor)',
      'Membedakan jenis buku fiksi dan nonfiksi, menentukan unsur intrinsik cerita, mengevaluasi pesan moral, serta menyusun bagian-bagian ulasan atau resensi buku sederhana',
      'Mengidentifikasi ragam hobi dan manfaatnya bagi kesehatan, kreativitas, serta pengembangan diri',
      'Memahami teks prosedur, mengurutkan langkah petunjuk membuat sesuatu, dan melengkapi kalimat prosedur dengan kata kerja imperatif',
      'Menyusun paragraf narasi menceritakan hobi serta mengevaluasi solusi dalam menyalurkan hobi agar seimbang dengan waktu belajar',
    ],
  },
  {
    id: 'bahasa_jawa',
    name: 'Bahasa Jawa',
    shortName: 'B. Jawa',
    studyTip: 'Pelajari tradisi/budaya Jawa (egrang, dhakon, jimpitan), unggah-ungguh basa, jinis tembung (dwilingga, garba, rinengga, camboran), pola ukara JWLK & pawarta, geguritan & macapat Kinanthi, sarta aksara Jawa & pasangane.',
    kisiKisi: [
      'Memahami isi bacaan informasi, narasi, dan deskripsi bertema tradisi/budaya (seperti egrang, dhakon, dan beras jimpitan)',
      'Menerapkan unggah-ungguh basa Jawa (mengubah kalimat basa krama ke ngoko serta menulis kalimat ngoko menjadi krama lugu)',
      'Memahami dan menentukan jenis-jenis kata: tembung dwilingga (termasuk dwilingga wantah dan dwilingga salin swara), tembung garba, tembung rinengga, dan tembung camboran',
      'Memahami struktur kalimat (ukara) berpola JWLK (jejer, wasesa, lesan, lan katrangan) serta ukara pawarta (kalimat berita)',
      'Memahami teks sastra geguritan dan tembang macapat (menentukan judul tembang serta paugeran guru gatra, guru wilangan, lan guru lagu pada tembang Kinanthi)',
      'Membaca, mengartikan, dan menulis Aksara Jawa beserta pasangannya (mengubah aksara Jawa ke tulisan Latin maupun sebaliknya)',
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
    studyTip: 'Al-Qur’an dan Hadist, Aqidah, Akhlak, Fikih dan Sejarah Peradaban Islam.',
    kisiKisi: [
      'Kaidah penulisan huruf hijaiyah bersambung dan mengidentifikasi sifat kelompok huruf hijaiyah',
      'Arti penggalan ayat Surah Al-\'Asr, jumlah ayat, dan memahami isi kandungan Surah Al-\'Asr ayat ke-2 dan ke-3',
      'Mengaitkan pesan Surah Al-\'Asr dengan masalah lingkungan sosial',
      'Mengidentifikasi hukum bacaan Mim Sukun (Izhar Syafawi dan Ikhfa Syafawi)',
      'Makna Asmaulhusna Al-Halim, Al-Hakim, Asy-Syakur, dan Al-Wadud',
      'Penerapan sifat Asy-Syakur dan Al-Halim dalam kehidupan sehari-hari',
      'Menentukan waktu mustajab untuk berdoa dan mengidentifikasi syarat/adab berdoa',
      'Istilah tawakal dan memahami konsep tawakal',
      'Sikap husnuzan kepada Allah dan mengidentifikasi lawan dari husnuzan',
      'Jenis puasa wajib, waktu puasa, dan mengidentifikasi dalil perintah puasa Ramadhan',
      'Rukun puasa dan mengidentifikasi jenis puasa sunnah',
      'Waktu pelaksanaan puasa sunnah Arafah dan mengetahui jumlah hari puasa sunnah Syawal',
      'Sebab utama peristiwa hijrah, pengertian peristiwa Hijrah, dan mengidentifikasi sahabat Nabi dalam perjalanan hijrah',
      'Strategi awal Nabi SAW di Madinah dan langkah kepemimpinan Nabi SAW di Madinah',
      'Istilah Muhajirin dan Ansar serta memahami ikatan persaudaraan kaum Muhajirin dan Ansar',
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
  ...MIXED_TYPE_QUESTIONS,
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
  const singleChoicePool = QUESTIONS.filter((q) => !q.type || q.type === 'single_choice');

  if (mode === 'per_mapel' && subjectId) {
    // Up to 40 randomized questions for the chosen subject
    const subjectQuestions = singleChoicePool.filter((q) => q.subjectId === subjectId);
    return shuffleArray(subjectQuestions).slice(0, 40);
  }

  const perSubjectCount = mode === 'simulasi_30' ? 3 : 2;
  const selected: Question[] = [];
  for (const subject of SUBJECTS) {
    const subjectQuestions = singleChoicePool.filter((q) => q.subjectId === subject.id);
    selected.push(...shuffleArray(subjectQuestions).slice(0, perSubjectCount));
  }
  return selected;
}
