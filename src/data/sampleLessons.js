export const LESSONS_BY_DIRECTION = {
  "id-en": {
    title: "Sapaan & Sehari-hari",
    questions: [
      {
        id: "id-en-1",
        instruction: "Terjemahkan kalimat ini ke Bahasa Inggris",
        prompt: "Selamat pagi, apa kabar?",
        audioText: "Selamat pagi, apa kabar?",
        audioLang: "id-ID",
        options: [
          "Good morning, how are you?",
          "Good night, where are you?",
          "Good morning, see you later.",
          "Hello, what is your name?",
        ],
        correctAnswer: "Good morning, how are you?",
        tip: "Gunakan 'Good morning' di pagi hari dan 'how are you?' untuk menanyakan kabar.",
      },
      {
        id: "id-en-2",
        instruction: "Terjemahkan kalimat ini ke Bahasa Inggris",
        prompt: "Saya mau pesan kopi.",
        audioText: "Saya mau pesan kopi.",
        audioLang: "id-ID",
        options: [
          "I want to order coffee.",
          "I like to sleep early.",
          "She wants to buy bread.",
          "We go to the station.",
        ],
        correctAnswer: "I want to order coffee.",
        tip: "'Order' umum dipakai saat memesan makanan atau minuman.",
      },
    ],
  },
  "en-id": {
    title: "Sapaan & Sehari-hari",
    questions: [
      {
        id: "en-id-1",
        instruction: "Terjemahkan kalimat ini ke Bahasa Indonesia",
        prompt: "Thank you for your help.",
        audioText: "Thank you for your help.",
        audioLang: "en-US",
        options: [
          "Terima kasih atas bantuanmu.",
          "Maaf saya datang terlambat.",
          "Sampai jumpa besok pagi.",
          "Apakah kamu sudah makan?",
        ],
        correctAnswer: "Terima kasih atas bantuanmu.",
        tip: "'Thank you for...' berarti 'terima kasih atas...'.",
      },
      {
        id: "en-id-2",
        instruction: "Terjemahkan kalimat ini ke Bahasa Indonesia",
        prompt: "Where is the bus stop?",
        audioText: "Where is the bus stop?",
        audioLang: "en-US",
        options: [
          "Di mana halte bus?",
          "Berapa harga tiket ini?",
          "Kapan kereta berangkat?",
          "Siapa nama guru itu?",
        ],
        correctAnswer: "Di mana halte bus?",
        tip: "Kata tanya 'Where is...' menanyakan lokasi suatu tempat.",
      },
    ],
  },



  "id-en": {
    title: "Sapaan & Sehari-hari",
    questions: [
      {
        id: "id-en-1",
        type: "choice",
        instruction: "Terjemahkan kalimat ini ke Bahasa Inggris",
        prompt: "Selamat pagi, apa kabar?",
        audioText: "Selamat pagi, apa kabar?",
        audioLang: "id-ID",
        options: [
          "Good morning, how are you?",
          "Good night, where are you?",
          "Good morning, see you later.",
          "Hello, what is your name?",
        ],
        correctAnswer: "Good morning, how are you?",
        tip: "Gunakan 'Good morning' di pagi hari dan 'how are you?' untuk menanyakan kabar.",
      },
      {
        id: "id-en-2",
        type: "word-bank",
        instruction: "Susun kata menjadi kalimat Bahasa Inggris",
        prompt: "Saya mau pesan kopi.",
        audioText: "Saya mau pesan kopi.",
        audioLang: "id-ID",
        wordBank: ["I", "want", "to", "order", "coffee", "tea", "am"],
        acceptedAnswers: [
          "I want to order coffee",
          "I want to order a coffee",
        ],
        displayAnswer: "I want to order coffee.",
        tip: "Pola dasar kalimat: Subjek (I) + kata kerja (want to order) + objek (coffee).",
      },
    ],
  },
  "en-id": {
    title: "Sapaan & Sehari-hari",
    questions: [
      {
        id: "en-id-1",
        type: "choice",
        instruction: "Terjemahkan kalimat ini ke Bahasa Indonesia",
        prompt: "Thank you for your help.",
        audioText: "Thank you for your help.",
        audioLang: "en-US",
        options: [
          "Terima kasih atas bantuanmu.",
          "Maaf saya datang terlambat.",
          "Sampai jumpa besok pagi.",
          "Apakah kamu sudah makan?",
        ],
        correctAnswer: "Terima kasih atas bantuanmu.",
        tip: "'Thank you for...' berarti 'terima kasih atas...'.",
      },
      {
        id: "en-id-2",
        type: "word-bank",
        instruction: "Susun kata menjadi kalimat Bahasa Indonesia",
        prompt: "Where is the bus stop?",
        audioText: "Where is the bus stop?",
        audioLang: "en-US",
        wordBank: ["Di", "mana", "halte", "bus", "stasiun", "kapan"],
        acceptedAnswers: ["Di mana halte bus"],
        displayAnswer: "Di mana halte bus?",
        tip: "Kata tanya lokasi 'Di mana' diletakkan di awal kalimat.",
      },
    ],
  },
};