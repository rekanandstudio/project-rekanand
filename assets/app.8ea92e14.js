/* ==========================================================================
   REKAN& STUDIO — PRODUCTION RUNTIME (ZERO EDITOR DEAD CODE, STRICT SECURITY)
   ========================================================================== */
(function () {
  'use strict';

  /* ========================================================================
     1. GLOBAL OBSERVABILITY (SAFE ERROR TELEMETRY WITHOUT PII)
     ======================================================================== */
  function reportNonFatal(scope, err) {
    if (typeof console !== 'undefined' && typeof console.warn === 'function') {
      var msg = err && err.message ? err.message : String(err || 'Unknown error');
      console.warn('[RekanApp:' + scope + ']', msg);
    }
  }

  window.addEventListener('error', function (ev) {
    if (ev && ev.target && ev.target !== window) return;
    reportNonFatal('RuntimeError', ev && ev.message ? ev.message : 'Script error');
  });

  window.addEventListener('unhandledrejection', function (ev) {
    reportNonFatal('UnhandledRejection', ev ? ev.reason : 'Promise rejected');
  });

  /* Non-blocking Google Fonts activation (CSP-safe: no inline onload handler) */
  var googleFontsEl = document.getElementById('googleFontsCss');
  if (googleFontsEl) googleFontsEl.media = 'all';

  /* ========================================================================
     2. SECURITY HELPERS (100% HTML ESCAPING & STRICT URL WHITELIST)
     ======================================================================== */
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeProjectUrl(rawUrl) {
    var trimmed = String(rawUrl == null ? '' : rawUrl).replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (!trimmed) return '#';
    if (trimmed.indexOf('//') === 0 || trimmed.indexOf('/\\') === 0) return '#';
    if (trimmed.charAt(0) === '#') return trimmed;
    if (trimmed.charAt(0) === '/') return trimmed;
    try {
      var parsed = new URL(trimmed);
      var proto = parsed.protocol.toLowerCase();
      if (proto === 'https:' || proto === 'http:' || proto === 'mailto:' || proto === 'tel:') {
        return parsed.href;
      }
    } catch (err) {
      reportNonFatal('SanitizeUrl', err);
    }
    return '#';
  }

  /* ========================================================================
     3. VERSIONED MEDIA MANIFEST & EXACT DIMENSIONS (ZERO CLS)
     ======================================================================== */
  var MEDIA_DIMS = {
    'media/client_1.v2.webp': [360, 180],
    'media/client_2.v2.webp': [241, 121],
    'media/client_3.v2.webp': [360, 180],
    'media/client_4.v2.webp': [360, 180],
    'media/client_5.v2.webp': [360, 180],
    'media/client_6.v2.webp': [360, 180],
    'media/client_7.v2.webp': [360, 180],
    'media/director_portrait.v2.webp': [718, 964],
    'media/hero_poster.v2.webp': [1280, 720],
    'media/proj_andai-ibu.v2.webp': [1280, 850],
    'media/proj_andai-ibu_g1.v2.webp': [1200, 501],
    'media/proj_andai-ibu_g2.v2.webp': [1200, 496],
    'media/proj_andai-ibu_g3.v2.webp': [1200, 454],
    'media/proj_four-points.v2.webp': [1169, 854],
    'media/proj_four-points_g1.v2.webp': [1200, 531],
    'media/proj_four-points_g2.v2.webp': [1200, 876],
    'media/proj_four-points_g3.v2.webp': [876, 900],
    'media/proj_garuda-yamato.v2.webp': [1242, 854],
    'media/proj_garuda-yamato_g1.v2.webp': [1120, 900],
    'media/proj_garuda-yamato_g2.v2.webp': [1000, 900],
    'media/proj_garuda-yamato_g3.v2.webp': [1200, 702],
    'media/proj_langkah-kedua.v2.webp': [1280, 535],
    'media/proj_langkah-kedua_g1.v2.webp': [1200, 504],
    'media/proj_langkah-kedua_g2.v2.webp': [1200, 517],
    'media/proj_langkah-kedua_g3.v2.webp': [1200, 501],
    'media/proj_pertamina-csr.v2.webp': [1280, 675],
    'media/proj_pertamina-csr_g1.v2.webp': [1200, 633],
    'media/proj_pertamina-csr_g2.v2.webp': [1200, 633],
    'media/proj_pertamina-csr_g3.v2.webp': [1200, 633],
    'media/proj_sabda-mofy.v2.webp': [1280, 570],
    'media/proj_sabda-mofy_g1.v2.webp': [1200, 534],
    'media/proj_sabda-mofy_g2.v2.webp': [1200, 534],
    'media/proj_sabda-mofy_g3.v2.webp': [1200, 534],
    'media/proj_simpeda-xxxv.v2.webp': [1280, 719],
    'media/proj_simpeda-xxxv_g1.v2.webp': [1200, 900],
    'media/proj_simpeda-xxxv_g2.v2.webp': [1200, 900],
    'media/proj_simpeda-xxxv_g3.v2.webp': [1200, 900],
    'media/proj_simpeda-xxxvi.v2.webp': [1280, 708],
    'media/proj_simpeda-xxxvi_g1.v2.webp': [868, 900],
    'media/proj_simpeda-xxxvi_g2.v2.webp': [1200, 856],
    'media/proj_simpeda-xxxvi_g3.v2.webp': [1200, 577],
    'media/proj_yamaha-gear.v2.webp': [1280, 717],
    'media/proj_yamaha-gear_g1.v2.webp': [1200, 672],
    'media/proj_yamaha-gear_g2.v2.webp': [1200, 672],
    'media/proj_yamaha-gear_g3.v2.webp': [1200, 672]
  };

  var HERO_MEDIA = {
    poster: 'media/hero_poster.v2.webp',
    webm: 'media/hero_showreel.v2.webm',
    mp4: 'media/hero_showreel.v2.mp4'
  };

  var CLIENT_LOGOS = [
    { id: 'client_1', name: 'Bank Kalbar', src: 'media/client_1.v2.webp' },
    { id: 'client_2', name: 'ANTAM', src: 'media/client_2.v2.webp' },
    { id: 'client_3', name: 'Bank Papua', src: 'media/client_3.v2.webp' },
    { id: 'client_4', name: 'Pertamina Patra Niaga', src: 'media/client_4.v2.webp' },
    { id: 'client_5', name: 'Four Points by Sheraton', src: 'media/client_5.v2.webp' },
    { id: 'client_6', name: 'GYS · Garuda Yamato Steel', src: 'media/client_6.v2.webp' },
    { id: 'client_7', name: 'Yamaha', src: 'media/client_7.v2.webp' }
  ];

  function buildProjectFallbackSvg(id, seed) {
    var s = Number(seed) || 0;
    switch (id) {
      case 'simpeda-xxxv':
        return '<svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="g35_' + s + '" cx="70%" cy="42%" r="65%"><stop offset="0%" stop-color="var(--art-amber)" stop-opacity="0.52"/><stop offset="48%" stop-color="var(--art-plum)" stop-opacity="0.34"/><stop offset="100%" stop-color="var(--stage-bg)"/></radialGradient></defs><rect width="1200" height="750" fill="var(--stage-bg)"/><rect width="1200" height="750" fill="url(#g35_' + s + ')"/><circle cx="810" cy="320" r="190" fill="none" stroke="var(--art-gold)" stroke-opacity="0.45" stroke-width="1.6"/></svg>';
      case 'simpeda-xxxvi':
        return '<svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="g36_' + s + '" cx="70%" cy="38%" r="68%"><stop offset="0%" stop-color="var(--art-teal)" stop-opacity="0.55"/><stop offset="52%" stop-color="var(--art-amber)" stop-opacity="0.26"/><stop offset="100%" stop-color="var(--stage-bg)"/></radialGradient></defs><rect width="1200" height="750" fill="var(--stage-bg)"/><rect width="1200" height="750" fill="url(#g36_' + s + ')"/></svg>';
      case 'four-points':
        return '<svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="gfp_' + s + '" cx="72%" cy="46%" r="65%"><stop offset="0%" stop-color="var(--art-gold)" stop-opacity="0.48"/><stop offset="55%" stop-color="var(--art-oxblood)" stop-opacity="0.78"/><stop offset="100%" stop-color="var(--stage-bg)"/></radialGradient></defs><rect width="1200" height="750" fill="var(--stage-bg)"/><rect width="1200" height="750" fill="url(#gfp_' + s + ')"/></svg>';
      case '2d-safety-induction':
        return '<svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="750" fill="var(--art-midnight)"/><circle cx="805" cy="355" r="76" fill="var(--art-steel)" fill-opacity="0.42"/></svg>';
      case 'langkah-kedua':
        return '<svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="750" fill="var(--stage-bg)"/><polygon points="760,115 910,115 1170,750 500,750" fill="var(--art-amber)" fill-opacity="0.28"/></svg>';
      case 'andai-ibu':
        return '<svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="gibu_' + s + '" cx="72%" cy="35%" r="65%"><stop offset="0%" stop-color="var(--art-plum)" stop-opacity="0.62"/><stop offset="100%" stop-color="var(--stage-bg)"/></radialGradient></defs><rect width="1200" height="750" fill="var(--stage-bg)"/><rect width="1200" height="750" fill="url(#gibu_' + s + ')"/></svg>';
      case 'sabda-mofy':
        return '<svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="gmof_' + s + '" cx="70%" cy="45%" r="60%"><stop offset="0%" stop-color="var(--art-crimson)" stop-opacity="0.58"/><stop offset="100%" stop-color="var(--stage-bg)"/></radialGradient></defs><rect width="1200" height="750" fill="var(--stage-bg)"/><rect width="1200" height="750" fill="url(#gmof_' + s + ')"/></svg>';
      case 'mak-abe-lowbat':
        return '<svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="750" fill="var(--stage-bg)"/><polygon points="550,750 855,0 1010,0 705,750" fill="var(--art-crimson)" fill-opacity="0.38"/></svg>';
      default:
        return '<svg viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="gprt_' + s + '" cx="72%" cy="42%" r="68%"><stop offset="0%" stop-color="var(--art-forest)" stop-opacity="0.68"/><stop offset="100%" stop-color="var(--stage-bg)"/></radialGradient></defs><rect width="1200" height="750" fill="var(--stage-bg)"/><rect width="1200" height="750" fill="url(#gprt_' + s + ')"/></svg>';
    }
  }

  /* ========================================================================
     4. SINGLE SOURCE OF TRUTH: BILINGUAL CONTENT & 9 PROJECTS CATALOG
     ======================================================================== */
  var I18N = {
    id: {
      doc_title: 'Rekan& Studio — Creative Agency Pontianak & Kalimantan Barat',
      doc_title_about: 'Tentang Kami — Rekan& Studio | Creative Agency Pontianak',
      doc_title_works: 'Portofolio Karya — Rekan& Studio | Creative Agency Pontianak',
      doc_title_services: 'Layanan Kreatif — Rekan& Studio | Creative Agency Pontianak',
      doc_title_contact: 'Kontak & Lokasi — Rekan& Studio | Creative Agency Pontianak',
      doc_desc: 'Rekan& Studio adalah creative agency di Pontianak, Kalimantan Barat untuk desain grafis, ilustrasi, videografi, animasi 2D & 3D, serta fotografi.',
      doc_desc_about: 'Kenali Rekan& Studio, creative agency di Pontianak, Kalimantan Barat sejak 2023 yang dipimpin Alfhian Nurhakim untuk kolaborasi visual lintas disiplin.',
      doc_desc_works: 'Portofolio creative agency Pontianak Rekan& Studio bersama Bank Kalbar, Bank Papua, Pertamina Patra Niaga, Four Points Pontianak, dan produksi film.',
      doc_desc_services: 'Lima layanan creative agency Rekan& Studio di Pontianak, Kalimantan Barat: Desain Grafis, Ilustrasi, Videografi, Animasi 2D & 3D, dan Fotografi.',
      doc_desc_contact: 'Hubungi Rekan& Studio, creative agency di Pontianak Tenggara, Kalimantan Barat melalui WhatsApp, email, atau kunjungi studio untuk proyek kreatif Anda.',
      skip_link: 'Lewati ke konten utama',
      preloader_skip_title: 'Klik untuk lewati intro',
      preloader_badge: 'REKAN& STUDIO · EST. 2023',
      preloader_skip: 'SKIP',
      preloader_coords: "PONTIANAK, KALBAR · 0°01'S 109°20'E",
      nav_home_aria: 'Beranda Rekan&',
      nav_primary_aria: 'Navigasi utama',
      lang_group_aria: 'Bahasa',
      menu_aria: 'Menu',
      nav_back: 'Semua karya',
      nav_work: 'Karya',
      nav_services: 'Layanan',
      nav_about: 'Tentang',
      nav_cta: 'Ngobrol yuk',
      hero_eyebrow: 'AGENSI KREATIF · PONTIANAK, KALIMANTAN BARAT · SEJAK 2023',
      hero_title: 'REKAN TERBAIK IDE-IDE VISUAL.',
      hero_lead: 'Kami percaya setiap ide punya cara untuk menjadi luar biasa. Kami adalah rumah bagi para pemikir, kreator, dan visual storyteller yang mengubah gagasan menjadi karya yang berani, relevan, dan berkesan.',
      hero_cta_1: 'Intip karya',
      hero_cta_2: 'Lempar idemu',
      hud_pause: 'Pause',
      hud_play: 'Play',
      clients_eyebrow: 'DIPERCAYA OLEH · KLIEN & MITRA',
      projects_eyebrow: 'LATEST PROJECT',
      projects_heading: 'KARYA PILIHAN',
      projects_sub: 'Klik satu project, intip cerita di baliknya.',
      project_card_aria_prefix: 'Buka proyek',
      archive_eyebrow: 'MASIH ADA LAGI',
      archive_count: '10 ARSIP KARYA',
      services_eyebrow: 'LAYANAN',
      services_heading: 'YANG BISA KAMI BIKIN',
      services_lead: 'Lima keahlian visual di bawah satu atap studio di Pontianak—dirancang satu meja bersama timmu.',
      manifesto_eyebrow: 'CARA KAMI KERJA',
      manifesto_heading: 'KAMI BUKAN VENDOR. KAMI MAU JADI REKANMU.',
      manifesto_body: 'Kami nggak mau cuma terima brief lalu menghilang. Kami duduk satu meja, ikut mikir, dan ikut deg-degan sampai karyanya tayang. Dari Kalbar, untuk brand di mana saja.',
      manifesto_cta: 'Kenalan dulu, yuk',
      stat_1: 'TAHUN BERDIRI',
      stat_2: 'KEAHLIAN, SATU TIM',
      stat_3: 'PROJECT TELAH SELESAI',
      faq_eyebrow: 'SERING DITANYA',
      faq_heading: 'FAQ',
      contact_eyebrow: 'KONTAK',
      contact_heading: 'Punya ide? KITA MASAK BARENG.',
      contact_wa_label: 'WHATSAPP',
      contact_email_label: 'EMAIL',
      contact_ig_label: 'INSTAGRAM',
      contact_addr_label: 'ALAMAT',
      contact_addr_val: 'Jl. Parit Haji Husin II, Komplek Paris Royal Residence, No. A9, Pontianak Tenggara 78124',
      contact_cta: 'Chat via WhatsApp',
      about_eyebrow: 'TENTANG KAMI',
      about_meta: 'PONTIANAK, KALIMANTAN BARAT · SEJAK 2023',
      about_title: 'KAMI PERCAYA, IDE BESAR DIMULAI DARI SEBUAH KOLABORASI.',
      about_intro: 'Bagi kami, setiap proyek adalah ruang untuk bereksplorasi, bertukar gagasan, dan menemukan cara baru dalam bercerita. Kami bukan hanya hadir untuk mengerjakan sesuatu, tetapi menjadi rekan dalam mewujudkan ide menjadi karya yang berarti.',
      director_role: 'DIREKTUR',
      director_chip: 'DIREKTUR',
      director_bio: 'Berangkat dari ekosistem kreatif Kalimantan Barat sejak 2023, Alfhian memimpin arah visual dan produksi lintas disiplin di Rekan&. Memastikan setiap karya dirancang langsung satu meja bersama klien, dari konsep awal hingga hari penayangan.',
      office_eyebrow: 'KANTOR',
      office_heading: 'MAMPIR KE KANTOR',
      office_addr_val: 'Jl. Parit Haji Husin II, Komplek Paris Royal Residence, No. A9, Pontianak Tenggara 78124 · WhatsApp: +62 851 742 626 19',
      office_maps: 'Buka di Google Maps',
      footer_line: 'Dari Kalbar, untuk semua · 2023–2026 Rekan& Studio',
      case_project_prefix: 'PROYEK',
      case_client: 'KLIEN',
      case_year: 'TAHUN / KATEGORI',
      case_category: 'DISIPLIN',
      case_location: 'LOKASI / TEMA',
      case_about: 'TENTANG PROYEK',
      case_about_film: 'TENTANG FILM',
      case_deliverables: 'YANG KAMI KERJAKAN',
      case_next: 'PROYEK BERIKUTNYA',
      case_gallery_prefix: 'GALERI'
    },
    en: {
      doc_title: 'Rekan& Studio — Creative Agency in Pontianak, West Kalimantan',
      doc_title_about: 'About Us — Rekan& Studio | Creative Agency in Pontianak',
      doc_title_works: 'Portfolio & Work — Rekan& Studio | Creative Agency in Pontianak',
      doc_title_services: 'Creative Services — Rekan& Studio | Creative Agency in Pontianak',
      doc_title_contact: 'Contact & Location — Rekan& Studio | Creative Agency in Pontianak',
      doc_desc: 'Rekan& Studio is a creative agency in Pontianak, West Kalimantan offering graphic design, illustration, videography, 2D & 3D animation, and photography.',
      doc_desc_about: 'Meet Rekan& Studio, a creative agency in Pontianak, West Kalimantan founded in 2023 and led by Alfhian Nurhakim for multidisciplinary visual collaboration.',
      doc_desc_works: 'Portfolio of Pontianak creative agency Rekan& Studio with Bank Kalbar, Bank Papua, Pertamina Patra Niaga, Four Points Pontianak, and film productions.',
      doc_desc_services: 'Five creative agency services by Rekan& Studio in Pontianak, West Kalimantan: Graphic Design, Illustration, Videography, 2D & 3D Animation, and Photography.',
      doc_desc_contact: 'Contact Rekan& Studio, a creative agency in Southeast Pontianak, West Kalimantan via WhatsApp, email, or visit our studio to discuss your project.',
      skip_link: 'Skip to main content',
      preloader_skip_title: 'Click to skip intro',
      preloader_badge: 'REKAN& STUDIO · SINCE 2023',
      preloader_skip: 'SKIP',
      preloader_coords: "PONTIANAK, WEST KALIMANTAN · 0°01'S 109°20'E",
      nav_home_aria: 'Rekan& Home',
      nav_primary_aria: 'Primary navigation',
      lang_group_aria: 'Language',
      menu_aria: 'Menu',
      nav_back: 'All work',
      nav_work: 'Work',
      nav_services: 'Services',
      nav_about: 'About',
      nav_cta: "Let's talk",
      hero_eyebrow: 'CREATIVE AGENCY · PONTIANAK, WEST KALIMANTAN · SINCE 2023',
      hero_title: 'YOUR BEST PARTNER FOR VISUAL IDEAS.',
      hero_lead: 'We believe every idea has a way to become extraordinary. We are home to thinkers, creators, and visual storytellers who turn concepts into bold, relevant, and memorable work.',
      hero_cta_1: 'Explore work',
      hero_cta_2: 'Pitch your idea',
      hud_pause: 'Pause',
      hud_play: 'Play',
      clients_eyebrow: 'TRUSTED BY · CLIENTS & PARTNERS',
      projects_eyebrow: 'LATEST PROJECT',
      projects_heading: 'SELECTED WORK',
      projects_sub: 'Click any project to peek behind the story.',
      project_card_aria_prefix: 'Open project',
      archive_eyebrow: 'AND THERE IS MORE',
      archive_count: '10 ARCHIVED WORKS',
      services_eyebrow: 'SERVICES',
      services_heading: 'WHAT WE CAN BUILD',
      services_lead: 'Five visual disciplines under one studio roof in Pontianak—crafted side-by-side at the same table with your team.',
      manifesto_eyebrow: 'HOW WE WORK',
      manifesto_heading: "WE AREN'T A VENDOR. WE WANT TO BE YOUR PARTNER.",
      manifesto_body: "We don't just take a brief and disappear. We sit at the same table, think together, and feel the butterflies until launch day. From West Kalimantan, for brands anywhere.",
      manifesto_cta: 'Get to know us',
      stat_1: 'YEAR FOUNDED',
      stat_2: 'DISCIPLINES, ONE TEAM',
      stat_3: 'COMPLETED PROJECTS',
      faq_eyebrow: 'FREQUENTLY ASKED',
      faq_heading: 'FAQ',
      contact_eyebrow: 'CONTACT',
      contact_heading: 'Got an idea? LET US COOK IT TOGETHER.',
      contact_wa_label: 'WHATSAPP',
      contact_email_label: 'EMAIL',
      contact_ig_label: 'INSTAGRAM',
      contact_addr_label: 'ADDRESS',
      contact_addr_val: 'Jl. Parit Haji Husin II, Komplek Paris Royal Residence, No. A9, Southeast Pontianak 78124',
      contact_cta: 'Chat via WhatsApp',
      about_eyebrow: 'ABOUT US',
      about_meta: 'PONTIANAK, WEST KALIMANTAN · SINCE 2023',
      about_title: 'WE BELIEVE GREAT IDEAS BEGIN WITH COLLABORATION.',
      about_intro: 'For us, every project is a space to explore, exchange ideas, and discover new ways to tell stories. We are not merely here to execute tasks, but to become your partner in turning ideas into meaningful work.',
      director_role: 'DIRECTOR',
      director_chip: 'DIRECTOR',
      director_bio: 'Rooted in West Kalimantan’s creative ecosystem since 2023, Alfhian leads multidisciplinary direction and production at Rekan&—working side-by-side with every client from initial concept to launch day.',
      office_eyebrow: 'OFFICE',
      office_heading: 'DROP BY THE OFFICE',
      office_addr_val: 'Jl. Parit Haji Husin II, Komplek Paris Royal Residence, No. A9, Southeast Pontianak 78124 · WhatsApp: +62 851 742 626 19',
      office_maps: 'Open in Google Maps',
      footer_line: 'From West Kalimantan, for everyone · 2023–2026 Rekan& Studio',
      case_project_prefix: 'PROJECT',
      case_client: 'CLIENT',
      case_year: 'YEAR / CATEGORY',
      case_category: 'DISCIPLINE',
      case_location: 'LOCATION / THEME',
      case_about: 'ABOUT THE PROJECT',
      case_about_film: 'ABOUT THE FILM',
      case_deliverables: 'WHAT WE DELIVERED',
      case_next: 'NEXT PROJECT',
      case_gallery_prefix: 'GALLERY'
    }
  };

  var PROJECTS = [
    {
      id: 'simpeda-xxxv',
      span: 'span-6',
      cover: 'media/proj_simpeda-xxxv.v2.webp',
      gallery: [
        'media/proj_simpeda-xxxv_g1.v2.webp',
        'media/proj_simpeda-xxxv_g2.v2.webp',
        'media/proj_simpeda-xxxv_g3.v2.webp'
      ],
      title_id: 'Undian Nasional Simpeda XXXV',
      title_en: 'Simpeda XXXV National Draw',
      client_id: 'Bank Kalbar',
      client_en: 'Bank Kalbar',
      tags_id: 'BRANDING · MASKOT · ANIMASI 3D',
      tags_en: 'BRANDING · MASCOT · 3D ANIMATION',
      year: '2024',
      location_id: 'Pontianak',
      location_en: 'Pontianak',
      isFilm: false,
      about_id: 'Proyek kolaborasi kreatif bersama Bank Kalbar dalam mendukung penyelenggaraan Undian Nasional Simpeda melalui pengembangan identitas visual, desain publikasi, motion graphics, animasi, hingga produksi audiovisual. Sebuah rangkaian karya visual yang dirancang untuk membangun pengalaman komunikasi acara secara menyeluruh.',
      about_en: 'A creative collaboration with Bank Kalbar supporting the Simpeda XXXV National Draw through visual identity, publication design, motion graphics, 3D animation, and audiovisual production crafted into one cohesive event experience.',
      deliverables_id: ['Logo dan branding', 'Marketing kit', 'Majalah wisata', 'Desain maskot 3D', 'Animasi 3D', 'Konten media sosial', 'Video profil'],
      deliverables_en: ['Logo & branding', 'Marketing kit', 'Travel magazine', '3D mascot design', '3D animation', 'Social media content', 'Profile video'],
      ext: null
    },
    {
      id: 'simpeda-xxxvi',
      span: 'span-6',
      cover: 'media/proj_simpeda-xxxvi.v2.webp',
      gallery: [
        'media/proj_simpeda-xxxvi_g1.v2.webp',
        'media/proj_simpeda-xxxvi_g2.v2.webp',
        'media/proj_simpeda-xxxvi_g3.v2.webp'
      ],
      title_id: 'Undian Nasional Simpeda XXXVI',
      title_en: 'Simpeda XXXVI National Draw',
      client_id: 'Bank Papua',
      client_en: 'Bank Papua',
      tags_id: 'BRANDING · MASKOT · ANIMASI 3D',
      tags_en: 'BRANDING · MASCOT · 3D ANIMATION',
      year: '2025',
      location_id: 'Papua',
      location_en: 'Papua',
      isFilm: false,
      about_id: 'Bersama Bank Papua, kami menghadirkan identitas visual Undian Nasional Simpeda XXXVI 2025 dengan mengangkat kekayaan alam dan budaya Papua sebagai napas utama kreativitasnya. Mulai dari branding, maskot, hingga animasi 3D, setiap elemen dirancang untuk merepresentasikan karakter dan keunikan tanah Papua. Opening animation 3D mengajak audiens menyelami cerita, budaya, dan keindahan alam Papua melalui perpaduan visual tradisional dan sentuhan modern. Tak hanya itu, majalah wisata turut membawa pembaca menjelajahi lanskap ikonik Papua, sementara Para si cenderawasih dan Caca si kasuari hadir sebagai maskot yang menjadi wajah sekaligus representasi semangat acara. Sebuah perayaan kreativitas yang membawa identitas Papua ke panggung nasional.',
      about_en: 'With Bank Papua, we infused the 2025 Simpeda XXXVI National Draw with the spirit of Papua—from branding and a travel magazine to a 3D opening animation and mascots Para the bird-of-paradise and Caca the cassowary.',
      deliverables_id: ['Logo dan branding', 'Marketing kit', 'Majalah wisata', 'Desain maskot', 'Animasi pembuka 3D', 'Konten media sosial', 'Video profil'],
      deliverables_en: ['Logo & branding', 'Marketing kit', 'Travel magazine', 'Mascot design', '3D opening animation', 'Social media content', 'Profile video'],
      ext: null
    },
    {
      id: 'four-points',
      span: '',
      cover: 'media/proj_four-points.v2.webp',
      gallery: [
        'media/proj_four-points_g1.v2.webp',
        'media/proj_four-points_g2.v2.webp',
        'media/proj_four-points_g3.v2.webp'
      ],
      title_id: 'Four Points by Sheraton Pontianak',
      title_en: 'Four Points by Sheraton Pontianak',
      client_id: 'Four Points by Sheraton Pontianak',
      client_en: 'Four Points by Sheraton Pontianak',
      tags_id: 'REELS · FOTOGRAFI',
      tags_en: 'REELS · PHOTOGRAPHY',
      year: '2024–2025',
      location_id: 'Pontianak',
      location_en: 'Pontianak',
      isFilm: false,
      about_id: 'Bersama Four Points by Sheraton Pontianak, kami mengabadikan pengalaman menginap melalui tiga video yang membawa penonton mengenal lebih dekat sisi lain dari sebuah perjalanan. Mulai dari atraksi lokal, pengalaman menikmati fasilitas hotel, hingga kenyamanan kamar, setiap cerita mempertemukan suasana modern dengan kehangatan budaya Kalimantan Barat. Melalui visual yang dekat dengan keseharian, kami ingin menunjukkan bahwa pengalaman menginap bukan hanya tentang tempat untuk beristirahat, tetapi juga tentang suasana, keramahan, dan hal-hal kecil yang membuat sebuah perjalanan terasa lebih berkesan. Selain produksi video, kami juga menghadirkan sesi fotografi hotel yang menangkap berbagai momen selama menginap, dari kenyamanan ruang hingga pengalaman santai yang membuat tamu merasa seperti di rumah.',
      about_en: 'Three hospitality reels and a dedicated hotel photography session for Four Points by Sheraton Pontianak—where modern stay comfort meets the cultural warmth of West Kalimantan.',
      deliverables_id: ['Instagram Reels (3 video)', 'Sesi foto hotel'],
      deliverables_en: ['Instagram Reels (3 videos)', 'Hotel photography session'],
      ext: {
        label_id: 'Tonton reels di Instagram',
        label_en: 'Watch reels on Instagram',
        url: 'https://www.instagram.com/reel/DVbZ4gyEmrh/'
      }
    },
    {
      id: '2d-safety-induction',
      span: '',
      cover: 'media/proj_garuda-yamato.v2.webp',
      gallery: [
        'media/proj_garuda-yamato_g1.v2.webp',
        'media/proj_garuda-yamato_g2.v2.webp',
        'media/proj_garuda-yamato_g3.v2.webp'
      ],
      title_id: '2D Safety Induction',
      title_en: '2D Safety Induction',
      client_id: 'Pertamina Patra Niaga',
      client_en: 'Pertamina Patra Niaga',
      tags_id: 'ANIMASI 2D',
      tags_en: '2D ANIMATION',
      year: '2024',
      location_id: 'Indonesia',
      location_en: 'Indonesia',
      isFilm: false,
      about_id: 'Video penjelasan animasi tentang Anti Bribery & Corruption untuk Pertamina Patra Niaga. Dibuat dengan motion graphic yang sederhana, storyboard, animasi, musik dan pengisi suara, video ini menjadi alat komunikasi perusahaan yang menegaskan komitmen pada transparansi dan integritas. Untuk acara perusahaan, kami juga merancang aset visual yang modern dan profesional, mencerminkan kekuatan baja, serta penjelasan yang bersih dan dinamis.',
      about_en: 'An animated explainer video and corporate event visual package on Anti Bribery & Corruption for PT Pertamina Patra Niaga, reinforcing transparency, strength, and integrity.',
      deliverables_id: ['Branding', 'Desain layout', 'Video animasi 2D', 'Aset visual acara', 'Motion graphic'],
      deliverables_en: ['Branding', 'Layout design', '2D animation video', 'Event visual assets', 'Motion graphics'],
      ext: null
    },
    {
      id: 'langkah-kedua',
      span: '',
      cover: 'media/proj_langkah-kedua.v2.webp',
      gallery: [
        'media/proj_langkah-kedua_g1.v2.webp',
        'media/proj_langkah-kedua_g2.v2.webp',
        'media/proj_langkah-kedua_g3.v2.webp'
      ],
      title_id: 'Langkah Kedua',
      title_en: 'Langkah Kedua',
      client_id: 'Produksi Film Pendek',
      client_en: 'Short Film Production',
      tags_id: 'FILM PENDEK · DRAMA',
      tags_en: 'SHORT FILM · DRAMA',
      year: '2024',
      location_id: 'Pontianak',
      location_en: 'Pontianak',
      isFilm: true,
      about_id: '"Langkah Kedua" adalah film pendek tentang seorang remaja di Pontianak yang bergulat dengan kecanduan judi online dan pinjaman online. Dengan latar kehidupan sehari-hari yang akrab bagi penonton, film ini menghadirkan cerita sederhana namun bermakna tentang keberanian, harapan dan kekuatan satu langkah kecil untuk mengubah masa depan.',
      about_en: '"Langkah Kedua" is a short drama set in Pontianak about a teenager struggling with online gambling and predatory loans—a grounded story about courage, hope, and taking one small step to change the future.',
      deliverables_id: ['Film pendek', 'Drama'],
      deliverables_en: ['Short film', 'Drama'],
      ext: {
        label_id: 'Tonton di YouTube',
        label_en: 'Watch on YouTube',
        url: 'https://youtu.be/EOiQyb5CcMY'
      }
    },
    {
      id: 'andai-ibu',
      span: 'span-6',
      cover: 'media/proj_andai-ibu.v2.webp',
      gallery: [
        'media/proj_andai-ibu_g1.v2.webp',
        'media/proj_andai-ibu_g2.v2.webp',
        'media/proj_andai-ibu_g3.v2.webp'
      ],
      title_id: 'Andai Ibu Bisa Terbang',
      title_en: 'If Mother Could Fly',
      client_id: 'Produksi Film Pendek',
      client_en: 'Short Film Production',
      tags_id: 'FILM PENDEK · DRAMA KELUARGA',
      tags_en: 'SHORT FILM · FAMILY DRAMA',
      year: '2024',
      location_id: 'Pontianak',
      location_en: 'Pontianak',
      isFilm: true,
      about_id: '"Andai Ibu Bisa Terbang" adalah film pendek tentang seorang anak dengan talasemia yang pelan-pelan memahami besarnya pengorbanan ibunya. Lewat momen-momen akrab keseharian, film ini mengalirkan kisah yang tenang namun kuat tentang ketangguhan, cinta dan harapan. Film ini membayangkan sebuah dunia di mana, andai para ibu bisa terbang, mereka mungkin bisa membantu anak-anak lain dengan gejala yang sama.',
      about_en: '"If Mother Could Fly" follows a child with thalassemia who gradually realizes the depth of a mother’s sacrifice—a quiet, resilient family story imagining a world where mothers could fly.',
      deliverables_id: ['Film pendek', 'Drama keluarga'],
      deliverables_en: ['Short film', 'Family drama'],
      ext: {
        label_id: 'Tonton di YouTube',
        label_en: 'Watch on YouTube',
        url: 'https://youtu.be/3dzyOvybQHo'
      }
    },
    {
      id: 'sabda-mofy',
      span: 'span-6',
      cover: 'media/proj_sabda-mofy.v2.webp',
      gallery: [
        'media/proj_sabda-mofy_g1.v2.webp',
        'media/proj_sabda-mofy_g2.v2.webp',
        'media/proj_sabda-mofy_g3.v2.webp'
      ],
      title_id: 'SABDA | MOFY',
      title_en: 'SABDA | MOFY',
      client_id: 'Meet On Friday (MOFY)',
      client_en: 'Meet On Friday (MOFY)',
      tags_id: 'VIDEO MUSIK',
      tags_en: 'MUSIC VIDEO',
      year: '2024',
      location_id: 'Pontianak',
      location_en: 'Pontianak',
      isFilm: false,
      about_id: 'Sabda adalah video musik bergenre rock yang menghadirkan energi, karakter, dan pesan melalui perpaduan musik yang kuat dengan visual yang dinamis. Mengusung nuansa rock yang ekspresif, proyek ini dibangun untuk menerjemahkan karakter lagu ke dalam pengalaman visual yang intens, sekaligus memperkuat identitas dan pesan yang ingin disampaikan melalui setiap adegannya.',
      about_en: 'Sabda is an expressive rock music video translating raw musical energy into dynamic lighting, intense visual pacing, and local artistic collaboration.',
      deliverables_id: ['Video musik', 'Kolaborasi seniman lokal'],
      deliverables_en: ['Music video', 'Local artist collaboration'],
      ext: {
        label_id: 'Tonton di YouTube',
        label_en: 'Watch on YouTube',
        url: 'https://www.youtube.com/watch?v=u7xbk-05HaQ'
      }
    },
    {
      id: 'mak-abe-lowbat',
      span: 'span-5',
      cover: 'media/proj_yamaha-gear.v2.webp',
      gallery: [
        'media/proj_yamaha-gear_g1.v2.webp',
        'media/proj_yamaha-gear_g2.v2.webp',
        'media/proj_yamaha-gear_g3.v2.webp'
      ],
      title_id: 'MAK, ABE LOWBAT',
      title_en: 'MAK, ABE LOWBAT',
      client_id: 'Historia Kreator',
      client_en: 'Historia Kreator',
      tags_id: 'FILM PENDEK · DRAMA KELUARGA',
      tags_en: 'SHORT FILM · FAMILY DRAMA',
      year: '2025',
      location_id: 'Pontianak',
      location_en: 'Pontianak',
      isFilm: true,
      about_id: 'Terlibat sebagai Visual Effects Artist dalam produksi film Mak Abe Lowbat, sebuah karya yang menghadirkan cerita dengan pendekatan yang dekat dan menghibur. Melalui pengerjaan visual effects, kami turut mendukung kebutuhan visual film agar setiap adegan dapat tersampaikan dengan lebih hidup dan utuh. Film ini menjadi bagian dari program Layar Anak di Jogja-NETPAC Asian Film Festival (JAFF) 2026, sebuah pengalaman yang mempertemukan karya lokal dengan ruang apresiasi perfilman yang lebih luas.',
      about_en: 'Contributed as a Visual Effects Artist to Mak Abe Lowbat, a film that brings an entertaining and relatable story to life. Through visual effects, we helped enhance the film’s visual storytelling, adding depth and supporting the overall atmosphere of each scene. The film was featured in the Layar Anak program at the 2026 Jogja-NETPAC Asian Film Festival (JAFF), bringing its story to a wider audience through one of Indonesia’s celebrated film festivals.',
      deliverables_id: ['Visual Effect Artist', '3D World Modelling'],
      deliverables_en: ['Visual Effect Artist', '3D World Modelling'],
      ext: null
    },
    {
      id: 'ars-harmonia',
      span: 'span-7',
      cover: 'media/proj_pertamina-csr.v2.webp',
      gallery: [
        'media/proj_pertamina-csr_g1.v2.webp',
        'media/proj_pertamina-csr_g2.v2.webp',
        'media/proj_pertamina-csr_g3.v2.webp'
      ],
      title_id: 'ARS HARMONIA',
      title_en: 'ARS HARMONIA',
      client_id: 'Hendri Lamiri',
      client_en: 'Hendri Lamiri',
      tags_id: 'FILM DOKUMENTER',
      tags_en: 'DOCUMENTARY FILM',
      year: '2024',
      location_id: 'Sungai Kupah',
      location_en: 'Sungai Kupah',
      isFilm: true,
      about_id: 'Di balik setiap alunan biola, ada perjalanan panjang yang menyimpan cerita. Ars Harmonia merupakan film dokumenter yang menelusuri perjalanan hidup Maestro Biola Hendri Lamiri, mulai dari awal perkenalannya dengan musik, pencarian jati diri sebagai musisi, hingga perjalanan menemukan makna dan tempatnya dalam dunia seni. Melalui perpaduan wawancara personal, dokumentasi perjalanan, dan arsip visual, film ini menghadirkan sisi lain seorang musisi yang selama ini dikenal melalui karyanya. Sebuah cerita tentang dedikasi, perjalanan, dan warisan musikal yang terus hidup dari satu generasi ke generasi berikutnya.',
      about_en: 'A documentary that explores the life and musical journey of violin maestro Hendri Lamiri. Through personal stories, reflections, and archival footage, the film offers an intimate look into his journey as a musician, from his early beginnings and search for artistic identity to the experiences that shaped his place in the world of music. Blending personal interviews with visual storytelling, Ars Harmonia goes beyond the music to reveal the human story behind the strings. A reflection on dedication, artistic expression, and the legacy carried through generations.',
      deliverables_id: ['Dana Indonesiaraya 2026', 'Dokumenter'],
      deliverables_en: ['Dana Indonesiaraya 2026', 'Documentary'],
      ext: {
        label_id: 'Tonton Ars Harmonia',
        label_en: 'Watch Ars Harmonia',
        url: 'https://youtu.be/hRr0IRLMXfY'
      }
    }
  ];

  var ARCHIVE = [
    { title_id: 'Campaign Adzan Bank Kalbar', title_en: 'Bank Kalbar Adzan Campaign', desc_id: 'Kampanye Ramadhan: lima video adzan, tayang tiap hari di televisi', desc_en: 'Ramadan campaign: five daily televised adzan videos' },
    { title_id: 'Ars Harmonia', title_en: 'Ars Harmonia', desc_id: 'Film dokumenter tentang maestro biola Hendri Lamiri', desc_en: 'Documentary film on violin maestro Hendri Lamiri' },
    { title_id: 'Video Duta Frontliner Bank Kalbar', title_en: 'Bank Kalbar Frontliner Ambassadors Video', desc_id: 'Video kampanye layanan frontliner perbankan', desc_en: 'Banking frontliner hospitality campaign video' },
    { title_id: 'Video Profil RSUD dr. Soedarso', title_en: 'RSUD dr. Soedarso Profile Video', desc_id: 'Video profil rumah sakit rujukan Kalimantan Barat', desc_en: 'Referral hospital institutional profile video for West Kalimantan' },
    { title_id: 'Merah Jam Dua', title_en: 'Merah Jam Dua', desc_id: 'Campaign Video Teater Karhutla', desc_en: 'Karhutla theater campaign video' },
    { title_id: 'Safety Induction Pertamina Patra Niaga', title_en: 'Pertamina Patra Niaga Safety Induction', desc_id: 'Animasi 2D budaya K3', desc_en: '2D animation for HSE safety culture induction' },
    { title_id: 'TVC Beras Pohon Bambu Hijau', title_en: 'Pohon Bambu Hijau Rice TVC', desc_id: 'Iklan TV 30 detik, "Buat Lauk Apapun, Pasti Bisa!"', desc_en: '30-second TVC, "Pair With Any Dish, You Got This!"' },
    { title_id: 'Majalah Disporapar Kalbar', title_en: 'Disporapar Kalbar Magazine', desc_id: 'Desain majalah kreatif pariwisata & kepemudaan', desc_en: 'Creative tourism & youth magazine design' },
    { title_id: 'Sepahla Creative Management', title_en: 'Sepahla Creative Management', desc_id: 'Sistem logo dan identitas branding', desc_en: 'Logo system and brand identity' },
    { title_id: 'HUT ke-61 Bank Kalbar', title_en: 'Bank Kalbar 61st Anniversary', desc_id: 'Identitas logo dan paket visual perayaan ke-61', desc_en: '61st anniversary logo identity and visual package' }
  ];

  var SERVICES = [
    { num: '01', id: 'Desain grafis', en: 'Graphic design', desc_id: 'Logo, branding, marketing kit, majalah, sampai konten media sosial yang enak dilihat dan susah dilupakan.', desc_en: 'Logos, branding, marketing kits, magazines, and social media content that look sharp and stay memorable.', icon: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.5 7.5"/></svg>' },
    { num: '02', id: 'Ilustrasi', en: 'Illustration', desc_id: 'Karakter dan maskot yang bikin sebuah tempat atau brand punya wajah.', desc_en: 'Characters and mascots that give a place or brand an unmistakable face.', icon: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01"/><path d="M9.5 15a3.5 3.5 0 0 0 5 0"/></svg>' },
    { num: '03', id: 'Videografi', en: 'Videography', desc_id: 'Iklan TV, video profil, video musik, dokumenter, sampai film pendek.', desc_en: 'TV commercials, company profiles, music videos, documentaries, and short films.', icon: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="6" width="14" height="12" rx="2"/><path d="M22 8l-6 4 6 4V8z"/></svg>' },
    { num: '04', id: 'Animasi 2D & 3D', en: '2D & 3D Animation', desc_id: 'Dari animasi pembuka acara nasional sampai video penjelasan yang akhirnya dimengerti orang.', desc_en: 'From national event opening animations to explainer videos people actually understand.', icon: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12"/></svg>' },
    { num: '05', id: 'Fotografi', en: 'Photography', desc_id: 'Foto hotel, produk, sampai dokumentasi acara, dengan komposisi yang disengaja.', desc_en: 'Hotel, product, and event photography crafted with intentional composition.', icon: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>' }
  ];

  var FAQS = [
    { q_id: 'Apa itu Rekan&?', q_en: 'What is Rekan&?', a_id: 'Rekan& adalah agensi kreatif asal Pontianak yang berdiri sejak 2023. Kami membantu brand, instansi, dan kreator menerjemahkan ide menjadi karya visual lintas desain, ilustrasi, video, animasi, dan fotografi.', a_en: 'Rekan& is a Pontianak-based creative agency founded in 2023, crafting visual work across design, illustration, video, animation, and photography.' },
    { q_id: 'Bisa bantu apa aja?', q_en: 'What can you help with?', a_id: 'Lima keahlian utama dalam satu tim: Desain Grafis, Ilustrasi, Videografi, Animasi 2D & 3D, serta Fotografi.', a_en: 'Five core disciplines in one team: Graphic Design, Illustration, Videography, 2D & 3D Animation, and Photography.' },
    { q_id: 'Kerja di luar Kalbar juga?', q_en: 'Do you work outside West Kalimantan?', a_id: 'Ya. Meski markas kami di Pontianak, kami berkolaborasi dengan klien dari berbagai daerah di Indonesia seperti Bank Papua, Pertamina Patra Niaga, dan PT Garuda Yamato Steel.', a_en: 'Yes. While based in Pontianak, we collaborate with clients across Indonesia including Bank Papua, Pertamina Patra Niaga, and PT Garuda Yamato Steel.' },
    { q_id: 'Siapa saja kliennya?', q_en: 'Who are your clients?', a_id: 'Perbankan daerah, BUMN, hotel jaringan internasional, manufaktur nasional, instansi pemerintahan, kampus, hingga musisi dan proyek film independen.', a_en: 'Regional banks, state-owned enterprises, international hotels, national manufacturers, government bodies, universities, and independent filmmakers.' },
    { q_id: 'Mulainya gimana?', q_en: 'How do we get started?', a_id: 'Kirim pesan lewat WhatsApp atau email dan ceritakan idemu meski masih mentah. Kita atur sesi obrolan untuk memetakan kebutuhan, jadwal, dan estimasi.', a_en: 'Message us on WhatsApp or email—even with a raw idea. We will set up a chat to map out scope, timeline, and budget.' }
  ];

  /* ========================================================================
     5. RUNTIME STATE (PURE IN-MEMORY, ZERO PERSISTENT STORAGE POISONING)
     ======================================================================== */
  var currentLang = 'id';
  var SITE_ORIGIN = 'https://rekanand.id';
  var isFileProtocol = window.location.protocol === 'file:';
  var initialPageTitle = document.title;
  var initialPageDescEl = document.querySelector('meta[name="description"]');
  var initialPageDesc = initialPageDescEl ? (initialPageDescEl.getAttribute('content') || '') : '';
  var initialPagePath = isFileProtocol ? '/' : ((window.location.pathname || '/').replace(/\/+$/, '') || '/');
  var initialProjectSlug = '';
  if (!isFileProtocol && initialPagePath.indexOf('/works/') === 0) {
    try { initialProjectSlug = decodeURIComponent(initialPagePath.slice(7)); } catch (err) { initialProjectSlug = ''; }
  }
  var isInitialBootstrap = true;
  var currentView = isFileProtocol ? 'home'
    : initialPagePath === '/about' ? 'about'
    : initialPagePath === '/works' ? 'works'
    : initialPagePath === '/services' ? 'services'
    : initialPagePath === '/contact' ? 'contact'
    : (initialProjectSlug && PROJECTS.some(function (p) { return p.id === initialProjectSlug; })) ? 'project'
    : 'home';
  var currentSection = null;
  var currentProjectId = (currentView === 'project' && initialProjectSlug) ? initialProjectSlug : PROJECTS[0].id;
  var sharedRevealObserver = null;
  var preloaderRafId = 0;
  var preloaderTimers = [];
  var routeTimerIn = 0;
  var routeTimerOut = 0;
  var routeTransitionToken = 0;
  var heroTypeTimer = 0;
  var lastOverHero = null;
  var navScrollRaf = 0;
  var heroUserPaused = false;
  var heroShowreelInitialized = false;
  var LEGACY_PROJECT_SLUG_ALIASES = {
    'garuda-yamato': '2d-safety-induction',
    'yamaha-gear': 'mak-abe-lowbat',
    'pertamina-csr': 'ars-harmonia'
  };

  function t(key) {
    var dict = I18N[currentLang] || I18N.id;
    return dict[key] !== undefined ? dict[key] : (I18N.id[key] || '');
  }

  function prefersReducedMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (err) {
      reportNonFatal('MatchMedia', err);
      return false;
    }
  }

  function toRootPath(src) {
    var s = String(src || '').trim();
    if (!s) return '';
    if (s.indexOf('http://') === 0 || s.indexOf('https://') === 0 || s.indexOf('data:') === 0) {
      return s;
    }
    var clean = s.replace(/^\/+/, '');
    return isFileProtocol ? clean : '/' + clean;
  }

  function imgDimAttrs(src) {
    var key = String(src || '').replace(/^\/+/, '');
    var d = MEDIA_DIMS[key];
    if (!d) return '';
    return ' width="' + d[0] + '" height="' + d[1] + '"';
  }

  function getProjectLocalized(p) {
    var isEn = currentLang === 'en';
    return {
      title: isEn ? p.title_en : p.title_id,
      client: isEn ? p.client_en : p.client_id,
      tags: isEn ? p.tags_en : p.tags_id,
      location: isEn ? p.location_en : p.location_id,
      about: isEn ? p.about_en : p.about_id,
      deliverables: isEn ? p.deliverables_en : p.deliverables_id,
      ext: p.ext ? {
        label: isEn ? p.ext.label_en : p.ext.label_id,
        url: sanitizeProjectUrl(p.ext.url)
      } : null
    };
  }

  /* Delegated CSP-safe broken image fallback (zero inline attributes) */
  document.addEventListener('error', function (ev) {
    var target = ev.target;
    if (!target || target.tagName !== 'IMG') return;
    if (target.classList.contains('ph-uploaded-media')) {
      target.classList.add('is-hidden');
    }
  }, true);

  /* ========================================================================
     6. PRELOADER, TYPEWRITER & SCROLL REVEALS (RACE-SAFE TIMERS)
     ======================================================================== */
  function clearPreloaderTimers() {
    if (preloaderRafId) {
      cancelAnimationFrame(preloaderRafId);
      preloaderRafId = 0;
    }
    while (preloaderTimers.length) {
      clearTimeout(preloaderTimers.pop());
    }
  }

  function finishPreloaderImmediately() {
    clearPreloaderTimers();
    document.body.classList.remove('intro-settling');
    var pre = document.getElementById('rekan-preloader');
    if (!pre) return;
    pre.classList.remove('is-ready', 'is-lifting');
    pre.classList.add('is-done');
  }

  function runStudioPreloader() {
    var pre = document.getElementById('rekan-preloader');
    if (!pre) return;

    if (prefersReducedMotion()) {
      finishPreloaderImmediately();
      runHeroTypewriter(true);
      return;
    }

    clearPreloaderTimers();
    preloaderTimers.push(setTimeout(function () {
      finishPreloaderImmediately();
      runHeroTypewriter(false);
    }, 1800));

    var bar = document.getElementById('preloaderBar');
    var counter = document.getElementById('preloaderCounter');
    pre.classList.remove('is-done', 'is-lifting');
    document.body.classList.add('intro-settling');
    if (bar) bar.style.transform = 'scaleX(0)';
    if (counter) counter.textContent = '00 — 100';
    requestAnimationFrame(function () { pre.classList.add('is-ready'); });

    var durationMs = 760;
    var startTs = performance.now();
    var lifted = false;

    function liftCurtain() {
      if (lifted) return;
      lifted = true;
      pre.classList.add('is-lifting');
      document.body.classList.remove('intro-settling');
      runHeroTypewriter(true);
      preloaderTimers.push(setTimeout(finishPreloaderImmediately, 630));
    }

    function step(now) {
      var raw = Math.min(1, (now - startTs) / durationMs);
      var eased = 1 - Math.pow(1 - raw, 3);
      var pct = Math.round(eased * 100);
      if (bar) bar.style.transform = 'scaleX(' + eased.toFixed(4) + ')';
      if (counter) counter.textContent = String(pct).padStart(2, '0') + ' — 100';
      if (raw < 1) {
        preloaderRafId = requestAnimationFrame(step);
      } else {
        preloaderTimers.push(setTimeout(liftCurtain, 90));
      }
    }
    preloaderRafId = requestAnimationFrame(step);
  }

  function runHeroTypewriter(forceRestart) {
    var textEl = document.getElementById('heroTitleText');
    if (!textEl) return;
    clearTimeout(heroTypeTimer);

    var fullText = t('hero_title');
    if (prefersReducedMotion()) {
      textEl.textContent = fullText;
      textEl.dataset.typedDone = '1';
      return;
    }
    if (!forceRestart && textEl.dataset.typedDone === '1' && textEl.textContent === fullText) return;

    textEl.dataset.typedDone = '0';
    textEl.textContent = '';
    var cursor = 0;
    function typeNextChar() {
      cursor++;
      textEl.textContent = fullText.slice(0, cursor);
      if (cursor < fullText.length) {
        var ch = fullText.charAt(cursor - 1);
        var delay = (ch === '.' || ch === ',' || ch === '—') ? 135 : (ch === ' ' ? 26 : 36);
        heroTypeTimer = setTimeout(typeNextChar, delay);
      } else {
        textEl.dataset.typedDone = '1';
      }
    }
    heroTypeTimer = setTimeout(typeNextChar, 140);
  }

  function parseStatDisplay(rawStr) {
    var str = String(rawStr || '').trim();
    var m = str.match(/^([^0-9-]*)([0-9]+)(.*)$/);
    if (!m) return { numeric: false, text: str };
    return { numeric: true, prefix: m[1] || '', target: parseInt(m[2], 10), suffix: m[3] || '', text: str };
  }

  function animateCountUp(el) {
    if (!el || el.dataset.counted === '1') return;
    el.dataset.counted = '1';
    var parsed = parseStatDisplay(el.getAttribute('data-count-target') || el.textContent);
    if (!parsed.numeric || prefersReducedMotion()) {
      el.textContent = parsed.text;
      return;
    }
    var target = parsed.target;
    var startVal = target > 1000 ? Math.max(0, target - 28) : 0;
    var dur = 760;
    var t0 = performance.now();
    function frame(now) {
      var p = Math.min(1, (now - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = parsed.prefix + String(Math.round(startVal + (target - startVal) * eased)) + parsed.suffix;
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = parsed.prefix + String(target) + parsed.suffix;
    }
    requestAnimationFrame(frame);
  }

  function refreshScrollReveals() {
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal-item').forEach(function (el) { el.classList.add('is-revealed'); });
      return;
    }
    document.documentElement.classList.add('motion-ready');
    if (!sharedRevealObserver) {
      sharedRevealObserver = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var target = entry.target;
          target.classList.add('is-revealed');
          target.querySelectorAll('[data-count-target]').forEach(animateCountUp);
          if (target.hasAttribute('data-count-target')) animateCountUp(target);
          obs.unobserve(target);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    }
    document.querySelectorAll('.view.active .reveal-item:not(.is-revealed)').forEach(function (el) {
      sharedRevealObserver.observe(el);
    });
  }

  /* ========================================================================
     7. ZERO SCROLL THRASHING NAVBAR SYNC
     ======================================================================== */
  function syncNavbarState() {
    var nav = document.getElementById('siteNavbar');
    var stage = currentView === 'project'
      ? document.getElementById('projectHeroStage')
      : currentView === 'about'
        ? document.getElementById('aboutHeroStage')
        : currentView === 'home'
          ? document.getElementById('mainHeroStage')
          : null;

    var overHero = stage ? stage.getBoundingClientRect().bottom > 82 : false;
    if (overHero !== lastOverHero) {
      lastOverHero = overHero;
      if (nav) nav.classList.toggle('over-hero', overHero);
    }
    document.body.classList.toggle('subview-active', currentView !== 'home');
  }

  function scheduleNavbarSync() {
    if (navScrollRaf) return;
    navScrollRaf = requestAnimationFrame(function () {
      navScrollRaf = 0;
      syncNavbarState();
    });
  }

  /* ========================================================================
     8. RENDERERS (100% ESCAPED, LAZY-LOADED, ZERO INLINE STYLE, A11Y READY)
     ======================================================================== */
  function resumeHeroVideoIfNeeded() {
    if (heroUserPaused || prefersReducedMotion() || currentView !== 'home') return;
    var videoEl = document.getElementById('heroVideoEl');
    if (!videoEl || !videoEl.paused) return;
    videoEl.muted = true;
    videoEl.defaultMuted = true;
    videoEl.playsInline = true;
    var p = videoEl.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function () {
        var playTxt = document.getElementById('heroPlayTxt');
        if (playTxt) playTxt.textContent = t('hud_play');
      });
    }
  }

  function renderHeroShowreel() {
    if (heroShowreelInitialized) return;
    var canvas = document.getElementById('heroMediaCanvas');
    var playBtn = document.getElementById('heroPlayBtn');
    if (!canvas) return;
    heroShowreelInitialized = true;

    var posterSrc = escapeHtml(toRootPath(HERO_MEDIA.poster));
    var posterDims = imgDimAttrs(HERO_MEDIA.poster);

    function showPosterFallback() {
      canvas.innerHTML = '<img src="' + posterSrc + '"' + posterDims + ' alt="Rekan&amp; Showreel" fetchpriority="high" decoding="async" />';
      if (playBtn) playBtn.classList.add('is-hidden');
    }

    if (prefersReducedMotion()) {
      showPosterFallback();
      return;
    }

    canvas.innerHTML =
      '<video id="heroVideoEl" poster="' + posterSrc + '" preload="auto" autoplay muted loop playsinline>' +
        '<source src="' + escapeHtml(toRootPath(HERO_MEDIA.webm)) + '" type="video/webm">' +
        '<source src="' + escapeHtml(toRootPath(HERO_MEDIA.mp4)) + '" type="video/mp4">' +
      '</video>';

    var videoEl = document.getElementById('heroVideoEl');
    if (videoEl) {
      videoEl.muted = true;
      videoEl.defaultMuted = true;
      videoEl.playsInline = true;
      videoEl.loop = true;

      var sources = videoEl.querySelectorAll('source');
      var lastSource = sources[sources.length - 1];
      videoEl.addEventListener('error', showPosterFallback, { once: true });
      if (lastSource) lastSource.addEventListener('error', showPosterFallback, { once: true });
      videoEl.addEventListener('playing', function () {
        var playTxt = document.getElementById('heroPlayTxt');
        if (playTxt) playTxt.textContent = t('hud_pause');
      });
      videoEl.addEventListener('pause', function () {
        var playTxt = document.getElementById('heroPlayTxt');
        if (playTxt) playTxt.textContent = t('hud_play');
      });

      var playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(function () {
          var playTxt = document.getElementById('heroPlayTxt');
          if (playTxt) playTxt.textContent = t('hud_play');
        });
      }
    }

    if (playBtn) {
      playBtn.classList.remove('is-hidden');
      var playLabel = document.getElementById('heroPlayTxt');
      if (playLabel) playLabel.textContent = t('hud_pause');
    }
  }

  function renderClientMarquee() {
    function buildTrack() {
      return CLIENT_LOGOS.map(function (c, i) {
        var safeSrc = escapeHtml(toRootPath(c.src));
        var safeName = escapeHtml(c.name);
        return '<div class="client-slot">' +
          '<span class="client-slot-num" aria-hidden="true">0' + (i + 1) + '</span>' +
          '<div class="client-logo-box">' +
            '<img src="' + safeSrc + '"' + imgDimAttrs(c.src) + ' alt="' + safeName + '" loading="lazy" decoding="async" />' +
          '</div>' +
        '</div>';
      }).join('');
    }
    var markup = buildTrack();
    var tA = document.getElementById('clientTrackA');
    var tB = document.getElementById('clientTrackB');
    if (tA) tA.innerHTML = markup;
    if (tB) tB.innerHTML = markup;
  }

  function buildCoverMarkup(project, altTitle, isHeroStage, isEager, svgSeed) {
    var safeSrc = escapeHtml(toRootPath(project.cover));
    var safeAlt = escapeHtml(altTitle);
    var loadingAttr = isEager ? ' loading="eager" fetchpriority="high"' : ' loading="lazy"';
    var seed = svgSeed !== undefined ? svgSeed : (isHeroStage ? 2 : 1);
    return '<div class="' + (isHeroStage ? 'stage-svg-wrap' : 'ph-art-layer') + '">' +
        buildProjectFallbackSvg(project.id, seed) +
      '</div>' +
      '<img class="ph-uploaded-media" src="' + safeSrc + '"' + imgDimAttrs(project.cover) + ' alt="' + safeAlt + '"' + loadingAttr + ' decoding="async" />';
  }

  function collectContainers(id, selector) {
    var list = [];
    var byId = document.getElementById(id);
    if (byId) list.push(byId);
    document.querySelectorAll(selector).forEach(function (el) {
      if (list.indexOf(el) === -1) list.push(el);
    });
    return list;
  }

  function renderProjectsGrid() {
    var grids = collectContainers('projectsGrid', '[data-static-grid="projects"]');
    if (!grids.length) return;
    var openPrefix = t('project_card_aria_prefix');
    grids.forEach(function (grid, gridIdx) {
      var seed = grid.hasAttribute('data-static-grid') ? (20 + gridIdx) : 1;
      grid.innerHTML = PROJECTS.map(function (p, idx) {
        var loc = getProjectLocalized(p);
        var delayClass = 'reveal-d-' + (idx % 3);
        var safeHref = escapeHtml('/works/' + encodeURIComponent(p.id) + '/');
        var safeAria = escapeHtml(openPrefix + ' ' + loc.title);
        return '<article class="project-card ' + escapeHtml(p.span) + ' reveal-item ' + delayClass + '">' +
          '<a class="project-card-link" href="' + safeHref + '" data-action="open-project" data-project-id="' + escapeHtml(p.id) + '" aria-label="' + safeAria + '">' +
            '<div class="ph-img">' +
              buildCoverMarkup(p, loc.title, false, false, seed) +
              '<div class="ph-card-vignette"></div>' +
              '<div class="ph-cursor-glow" aria-hidden="true"></div>' +
              '<div class="ph-badge-top">' +
                '<span class="ph-chip">' + String(idx + 1).padStart(2, '0') + ' / 09</span>' +
                '<span class="ph-chip">' + escapeHtml(loc.location) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="project-meta-row">' +
              '<div>' +
                '<div class="mono">' + escapeHtml(loc.tags) + '</div>' +
                '<h3 class="project-title">' + escapeHtml(loc.title) + '</h3>' +
                '<div class="project-client">' + escapeHtml(loc.client) + '</div>' +
              '</div>' +
              '<span class="project-arrow" aria-hidden="true">' +
                '<svg class="icon" viewBox="0 0 24 24"><path d="M7 17L17 7M7 7h10v10"/></svg>' +
              '</span>' +
            '</div>' +
          '</a>' +
        '</article>';
      }).join('');
    });
    refreshScrollReveals();
  }

  function renderArchiveServicesFaq() {
    var isEn = currentLang === 'en';
    var archContainers = collectContainers('archiveLedger', '[data-static-grid="archive"]');
    if (archContainers.length) {
      var archMarkup = ARCHIVE.map(function (a, i) {
        var delayClass = 'reveal-d-' + Math.min(i, 4);
        return '<div class="archive-row reveal-item ' + delayClass + '">' +
          '<div class="mono">' + String(i + 1).padStart(2, '0') + '</div>' +
          '<div class="archive-name">' + escapeHtml(isEn ? a.title_en : a.title_id) + '</div>' +
          '<div class="archive-desc">' + escapeHtml(isEn ? a.desc_en : a.desc_id) + '</div>' +
        '</div>';
      }).join('');
      archContainers.forEach(function (el) { el.innerHTML = archMarkup; });
    }

    var srvContainers = collectContainers('servicesRows', '[data-static-grid="services"]');
    if (srvContainers.length) {
      var srvMarkup = SERVICES.map(function (s, i) {
        var delayClass = 'reveal-d-' + Math.min(i, 4);
        return '<div class="service-row reveal-item ' + delayClass + '">' +
          '<div class="mono pt-xs">' + escapeHtml(s.num) + '</div>' +
          '<div>' +
            '<h3 class="display-md">' + escapeHtml(isEn ? s.en : s.id) + '</h3>' +
            '<p class="service-desc">' + escapeHtml(isEn ? s.desc_en : s.desc_id) + '</p>' +
          '</div>' +
          '<span class="service-icon">' + s.icon + '</span>' +
        '</div>';
      }).join('');
      srvContainers.forEach(function (el) { el.innerHTML = srvMarkup; });
    }

    var faqContainers = collectContainers('faqList', '[data-static-grid="faq"]');
    var staticFaqIdx = 0;
    faqContainers.forEach(function (faqEl) {
      var isStatic = faqEl.hasAttribute('data-static-grid');
      var prefix = isStatic
        ? (staticFaqIdx === 0 ? 'srv-faq' : 'srv-faq-' + staticFaqIdx)
        : 'faq';
      if (isStatic) staticFaqIdx++;
      faqEl.innerHTML = FAQS.map(function (f, i) {
        var isOpen = i === 0;
        var panelId = prefix + '-panel-' + i;
        var btnId = prefix + '-btn-' + i;
        return '<div class="faq-item' + (isOpen ? ' open' : '') + '">' +
          '<button type="button" id="' + btnId + '" class="faq-btn" data-action="toggle-faq" aria-expanded="' + (isOpen ? 'true' : 'false') + '" aria-controls="' + panelId + '">' +
            '<span>' + escapeHtml(isEn ? f.q_en : f.q_id) + '</span>' +
            '<span class="faq-icon" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>' +
          '</button>' +
          '<div id="' + panelId + '" class="faq-body" role="region" aria-labelledby="' + btnId + '">' +
            escapeHtml(isEn ? f.a_en : f.a_id) +
          '</div>' +
        '</div>';
      }).join('');
    });
    refreshScrollReveals();
  }

  function renderProjectDetail(projectId) {
    var idx = PROJECTS.findIndex(function (p) { return p.id === projectId; });
    if (idx === -1) return false;
    currentProjectId = projectId;

    var p = PROJECTS[idx];
    var nextP = PROJECTS[(idx + 1) % PROJECTS.length];
    var loc = getProjectLocalized(p);
    var nextLoc = getProjectLocalized(nextP);

    syncPageMetadata('project', null);

    var heroCanvas = document.getElementById('projectHeroCanvas');
    if (heroCanvas) heroCanvas.innerHTML = buildCoverMarkup(p, loc.title, true, true);

    var tel = document.getElementById('projectHeroTelemetry');
    if (tel) {
      tel.innerHTML =
        '<span class="mono hero-stagger stagger-0">' + escapeHtml(t('case_project_prefix')) + ' ' + String(idx + 1).padStart(2, '0') + ' / 09 · ' + escapeHtml(loc.client) + '</span>' +
        '<span class="mono hero-stagger stagger-40">' + escapeHtml(loc.location) + ' · ' + escapeHtml(p.year) + '</span>';
    }

    var extHeroBtn = loc.ext && loc.ext.url !== '#'
      ? '<div class="stage-actions hero-stagger stagger-180"><a href="' + escapeHtml(loc.ext.url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-stage-primary"><span>' + escapeHtml(loc.ext.label) + '</span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M7 7h10v10"/></svg></a></div>'
      : '';

    var heroContent = document.getElementById('projectHeroContent');
    if (heroContent) {
      heroContent.innerHTML =
        '<div class="stage-grid">' +
          '<div class="stage-copy">' +
            '<div class="mono hero-stagger stagger-60">' + escapeHtml(loc.tags) + '</div>' +
            '<h1 class="display-xl hero-stagger stagger-120">' + escapeHtml(loc.title) + '</h1>' +
            extHeroBtn +
          '</div>' +
        '</div>' +
        '<div class="case-meta-strip hero-stagger stagger-230">' +
          '<div class="case-meta-cell"><div class="mono">' + escapeHtml(t('case_client')) + '</div><div class="case-meta-val">' + escapeHtml(loc.client) + '</div></div>' +
          '<div class="case-meta-cell"><div class="mono">' + escapeHtml(t('case_year')) + '</div><div class="case-meta-val">' + escapeHtml(p.year) + '</div></div>' +
          '<div class="case-meta-cell"><div class="mono">' + escapeHtml(t('case_category')) + '</div><div class="case-meta-val">' + escapeHtml(loc.tags) + '</div></div>' +
          '<div class="case-meta-cell"><div class="mono">' + escapeHtml(t('case_location')) + '</div><div class="case-meta-val">' + escapeHtml(loc.location) + '</div></div>' +
        '</div>';
    }

    var galleryLabel = t('case_gallery_prefix');
    var galleryHtml = p.gallery.map(function (gSrc, gIdx) {
      var num = gIdx + 1;
      var safeSrc = escapeHtml(toRootPath(gSrc));
      var safeAlt = escapeHtml(loc.title + ' — ' + galleryLabel + ' 0' + num);
      return '<div class="ph-img reveal-item reveal-d-' + gIdx + '">' +
        '<div class="ph-art-layer">' + buildProjectFallbackSvg(p.id, 10 + num) + '</div>' +
        '<img class="ph-uploaded-media" src="' + safeSrc + '"' + imgDimAttrs(gSrc) + ' alt="' + safeAlt + '" loading="lazy" decoding="async" />' +
        '<div class="ph-card-vignette"></div>' +
        '<div class="ph-badge-top"><span class="ph-chip">' + escapeHtml(galleryLabel) + ' 0' + num + '</span><span class="ph-chip">4:3</span></div>' +
      '</div>';
    }).join('');

    var extBodyBtn = loc.ext && loc.ext.url !== '#'
      ? '<div class="mt-26"><a href="' + escapeHtml(loc.ext.url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-accent"><span>' + escapeHtml(loc.ext.label) + '</span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M7 7h10v10"/></svg></a></div>'
      : '';

    var nextHref = escapeHtml('/works/' + encodeURIComponent(nextP.id) + '/');
    var bodyEl = document.getElementById('projectBodyContent');
    if (bodyEl) {
      bodyEl.innerHTML =
        '<div class="case-editorial-grid reveal-item">' +
          '<div>' +
            '<div class="mono">' + escapeHtml(p.isFilm ? t('case_about_film') : t('case_about')) + '</div>' +
            '<p class="lead mt-16">' + escapeHtml(loc.about) + '</p>' +
            extBodyBtn +
          '</div>' +
          '<div>' +
            '<div class="mono">' + escapeHtml(t('case_deliverables')) + '</div>' +
            '<ul class="deliverable-list">' +
              loc.deliverables.map(function (d, di) {
                return '<li><span>' + escapeHtml(d) + '</span><span class="mono">0' + (di + 1) + '</span></li>';
              }).join('') +
            '</ul>' +
          '</div>' +
        '</div>' +
        '<div class="case-gallery-3">' + galleryHtml + '</div>' +
        '<a class="next-project-banner reveal-item" href="' + nextHref + '" data-action="open-project" data-project-id="' + escapeHtml(nextP.id) + '">' +
          '<div class="next-project-bg">' + buildCoverMarkup(nextP, nextLoc.title, true, false) + '</div>' +
          '<div class="next-project-scrim"></div>' +
          '<div class="next-project-fg">' +
            '<div>' +
              '<div class="mono">' + escapeHtml(t('case_next')) + '</div>' +
              '<div class="display-lg mt-sm">' + escapeHtml(nextLoc.title) + '</div>' +
              '<div class="mono mt-sm">' + escapeHtml(nextLoc.client) + ' · ' + escapeHtml(nextLoc.tags) + '</div>' +
            '</div>' +
            '<span class="btn btn-stage-glass next-project-arrow-btn" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><path d="M7 17L17 7M7 7h10v10"/></svg></span>' +
          '</div>' +
        '</a>';
    }
    refreshScrollReveals();
    return true;
  }

  function applyTranslations() {
    var dict = I18N[currentLang] || I18N.id;
    document.documentElement.lang = currentLang;
    syncPageMetadata(currentView, currentSection);

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (dict[key] !== undefined) el.textContent = dict[key];
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-title');
      if (dict[k]) el.setAttribute('title', dict[k]);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-aria');
      if (dict[k]) el.setAttribute('aria-label', dict[k]);
    });

    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      var active = btn.getAttribute('data-lang') === currentLang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    var videoEl = document.getElementById('heroVideoEl');
    var playTxt = document.getElementById('heroPlayTxt');
    if (videoEl && playTxt) {
      playTxt.textContent = videoEl.paused ? t('hud_play') : t('hud_pause');
    }
  }

  /* ========================================================================
     9. HASH ROUTING & RACE-SAFE VIEW SWITCHING
     ======================================================================== */
  function closeMobileDrawer(restoreFocus) {
    var drawer = document.getElementById('mobileDrawer');
    var toggle = document.getElementById('mobileMenuToggle');
    if (drawer && drawer.classList.contains('open')) {
      drawer.classList.remove('open');
      if (toggle) {
        toggle.setAttribute('aria-expanded', 'false');
        if (restoreFocus) toggle.focus();
      }
    }
  }

  function truncateMetaDesc(text, maxLen) {
    var limit = maxLen || 158;
    var clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (clean.length <= limit) return clean;
    return clean.slice(0, limit - 1).replace(/\s+$/, '') + '…';
  }

  function setMetaTag(selector, attr, value) {
    var el = document.querySelector(selector);
    if (el && value) el.setAttribute(attr, value);
  }

  function normalizePathname(pathStr) {
    return String(pathStr || '/').replace(/\/+$/, '') || '/';
  }

  function syncPageMetadata(viewName, scrollTargetId) {
    var title = t('doc_title');
    var desc = t('doc_desc');
    var targetPath = resolveTargetPath(viewName, scrollTargetId, currentProjectId);
    var normalizedTargetPath = normalizePathname(targetPath);
    var preserveInitialStatic = (
      isInitialBootstrap &&
      currentLang === 'id' &&
      normalizedTargetPath === normalizePathname(initialPagePath)
    );
    var canonicalUrl = SITE_ORIGIN + targetPath;
    var ogImage = SITE_ORIGIN + '/media/hero_poster.v2.webp';

    if (viewName === 'project') {
      var proj = PROJECTS.find(function (p) { return p.id === currentProjectId; });
      if (proj) {
        var loc = getProjectLocalized(proj);
        title = loc.title + ' — Rekan& Studio';
        desc = truncateMetaDesc(loc.about, 158);
        ogImage = SITE_ORIGIN + '/' + String(proj.cover || '').replace(/^\/+/, '');
      }
    } else if (viewName === 'about') {
      title = t('doc_title_about');
      desc = t('doc_desc_about');
      ogImage = SITE_ORIGIN + '/media/director_portrait.v2.webp';
    } else if (viewName === 'works') {
      title = t('doc_title_works');
      desc = t('doc_desc_works');
      ogImage = SITE_ORIGIN + '/media/proj_simpeda-xxxv.v2.webp';
    } else if (viewName === 'services') {
      title = t('doc_title_services');
      desc = t('doc_desc_services');
    } else if (viewName === 'contact') {
      title = t('doc_title_contact');
      desc = t('doc_desc_contact');
    }

    if (preserveInitialStatic) {
      if (initialPageTitle) title = initialPageTitle;
      if (initialPageDesc) desc = initialPageDesc;
    }

    document.title = title;
    setMetaTag('meta[name="description"]', 'content', desc);
    setMetaTag('link[rel="canonical"]', 'href', canonicalUrl);
    setMetaTag('meta[property="og:title"]', 'content', title);
    setMetaTag('meta[property="og:description"]', 'content', desc);
    setMetaTag('meta[property="og:url"]', 'content', canonicalUrl);
    setMetaTag('meta[property="og:image"]', 'content', ogImage);
    setMetaTag('meta[name="twitter:card"]', 'content', 'summary_large_image');
    setMetaTag('meta[name="twitter:title"]', 'content', title);
    setMetaTag('meta[name="twitter:description"]', 'content', desc);
    setMetaTag('meta[name="twitter:image"]', 'content', ogImage);
  }

  function syncDocumentTitle(viewName, scrollTargetId) {
    syncPageMetadata(viewName, scrollTargetId);
  }

  function resolveTargetPath(viewName, scrollTargetId, projectId) {
    if (viewName === 'project' && projectId) {
      return '/works/' + encodeURIComponent(projectId) + '/';
    }
    if (viewName === 'about') return '/about/';
    if (viewName === 'works') return '/works/';
    if (viewName === 'services') return '/services/';
    if (viewName === 'contact') return '/contact/';
    return '/';
  }

  function syncUrlPath(viewName, scrollTargetId, projectId, useReplace) {
    if (isFileProtocol) return;
    var targetPath = resolveTargetPath(viewName, scrollTargetId, projectId);
    if (window.location.pathname !== targetPath || window.location.hash) {
      try {
        if (useReplace && window.history.replaceState) {
          window.history.replaceState(null, '', targetPath);
        } else if (window.history.pushState) {
          window.history.pushState(null, '', targetPath);
        }
      } catch (err) {
        reportNonFatal('HistoryApi', err);
      }
    }
  }

  function switchView(viewName, scrollTargetId, beforeSwapFn, options) {
    var opts = options || {};
    closeMobileDrawer(false);

    /* If target standalone static view is not in current DOM, navigate to real static URL (or home section on file://) */
    if (!document.getElementById('view-' + viewName)) {
      if (isFileProtocol) {
        var fallbackSec = viewName === 'works' ? 'karya'
          : viewName === 'services' ? 'layanan'
          : viewName === 'contact' ? 'kontak'
          : scrollTargetId;
        switchView('home', fallbackSec, beforeSwapFn, opts);
        return;
      }
      var navUrl = resolveTargetPath(viewName, scrollTargetId, opts.projectId || currentProjectId);
      if (opts.replaceHistory && window.location.replace) {
        window.location.replace(navUrl);
      } else {
        window.location.assign(navUrl);
      }
      return;
    }

    if (!opts.skipHash) {
      syncUrlPath(viewName, scrollTargetId, opts.projectId || currentProjectId, !!opts.replaceHistory);
    }

    if (currentView === viewName && !beforeSwapFn) {
      currentSection = viewName === 'home' ? (scrollTargetId || null) : null;
      syncDocumentTitle(viewName, currentSection);
      if (scrollTargetId) {
        var sec = document.getElementById(scrollTargetId);
        if (sec) sec.scrollIntoView({ behavior: opts.instant ? 'auto' : 'smooth' });
      } else if (!opts.instant) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      scheduleNavbarSync();
      return;
    }

    clearTimeout(routeTimerIn);
    clearTimeout(routeTimerOut);
    routeTransitionToken++;
    var myToken = routeTransitionToken;

    function performSwap() {
      if (typeof beforeSwapFn === 'function') beforeSwapFn();
      currentView = viewName;
      currentSection = viewName === 'home' ? (scrollTargetId || null) : null;

      ['home', 'project', 'about', 'works', 'services', 'contact'].forEach(function (name) {
        var v = document.getElementById('view-' + name);
        if (!v) return;
        var active = name === viewName;
        v.classList.toggle('active', active);
        v.classList.remove('view-entering');
        v.hidden = !active;
      });

      var targetView = document.getElementById('view-' + viewName);
      if (targetView && !opts.instant && !prefersReducedMotion()) {
        targetView.classList.add('view-entering');
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { targetView.classList.remove('view-entering'); });
        });
      }

      syncDocumentTitle(viewName, currentSection);

      if (scrollTargetId) {
        var secEl = document.getElementById(scrollTargetId);
        if (secEl) secEl.scrollIntoView({ behavior: 'auto' });
      } else if (!opts.instant) {
        window.scrollTo(0, 0);
      }
      lastOverHero = null;
      syncNavbarState();
      refreshScrollReveals();
      if (viewName === 'home') {
        if (!heroShowreelInitialized) renderHeroShowreel();
        else resumeHeroVideoIfNeeded();
      }
    }

    var curtain = document.getElementById('view-transition-curtain');
    if (!curtain || opts.instant || prefersReducedMotion()) {
      if (curtain) curtain.classList.remove('is-wiping-in', 'is-wiping-out');
      performSwap();
      return;
    }

    curtain.classList.remove('is-wiping-out');
    curtain.classList.add('is-wiping-in');
    routeTimerIn = setTimeout(function () {
      if (myToken !== routeTransitionToken) return;
      performSwap();
      curtain.classList.remove('is-wiping-in');
      curtain.classList.add('is-wiping-out');
      routeTimerOut = setTimeout(function () {
        if (myToken !== routeTransitionToken) return;
        curtain.classList.remove('is-wiping-out');
        syncNavbarState();
      }, 340);
    }, 220);
  }

  function routeFromLocation(isInitial) {
    /* 1. Backward compatibility for legacy hash URLs without creating extra history entries */
    var rawHash = (window.location.hash || '').replace(/^#/, '');
    var cleanHash = rawHash.replace(/\/+$/, '');
    if (cleanHash) {
      var hashSlug = '';
      if (cleanHash.indexOf('project/') === 0) {
        try { hashSlug = decodeURIComponent(cleanHash.slice(8)).replace(/\/+$/, ''); } catch (err) { reportNonFatal('HashDecode', err); }
        if (Object.prototype.hasOwnProperty.call(LEGACY_PROJECT_SLUG_ALIASES, hashSlug)) {
          hashSlug = LEGACY_PROJECT_SLUG_ALIASES[hashSlug];
        }
        if (PROJECTS.some(function (p) { return p.id === hashSlug; })) {
          switchView('project', null, function () { renderProjectDetail(hashSlug); }, {
            skipHash: false,
            replaceHistory: true,
            instant: !!isInitial,
            projectId: hashSlug
          });
          return;
        }
        switchView('home', null, null, { skipHash: false, replaceHistory: true, instant: true });
        return;
      }
      var decodedBareHash = '';
      try { decodedBareHash = decodeURIComponent(cleanHash); } catch (err) { reportNonFatal('HashDecode', err); }
      if (Object.prototype.hasOwnProperty.call(LEGACY_PROJECT_SLUG_ALIASES, decodedBareHash)) {
        var mappedBareSlug = LEGACY_PROJECT_SLUG_ALIASES[decodedBareHash];
        switchView('project', null, function () { renderProjectDetail(mappedBareSlug); }, {
          skipHash: false,
          replaceHistory: true,
          instant: !!isInitial,
          projectId: mappedBareSlug
        });
        return;
      }
      if (cleanHash === 'tentang') {
        switchView('about', null, null, { skipHash: false, replaceHistory: true, instant: !!isInitial });
        return;
      }
      if (cleanHash === 'karya') {
        switchView('works', null, null, { skipHash: false, replaceHistory: true, instant: !!isInitial });
        return;
      }
      if (cleanHash === 'layanan') {
        switchView('services', null, null, { skipHash: false, replaceHistory: true, instant: !!isInitial });
        return;
      }
      if (cleanHash === 'kontak') {
        switchView('contact', null, null, { skipHash: false, replaceHistory: true, instant: !!isInitial });
        return;
      }
      if (cleanHash === 'home') {
        switchView('home', null, null, { skipHash: false, replaceHistory: true, instant: !!isInitial });
        return;
      }
    }

    /* 2. Clean static path routing (each of the 14 routes renders its own view) */
    var pathname = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    if (pathname.indexOf('/works/') === 0) {
      var slug = '';
      try { slug = decodeURIComponent(pathname.slice(7)); } catch (err) { reportNonFatal('PathDecode', err); }
      if (Object.prototype.hasOwnProperty.call(LEGACY_PROJECT_SLUG_ALIASES, slug)) {
        var mappedPathSlug = LEGACY_PROJECT_SLUG_ALIASES[slug];
        switchView('project', null, function () { renderProjectDetail(mappedPathSlug); }, {
          skipHash: false,
          replaceHistory: true,
          instant: !!isInitial,
          projectId: mappedPathSlug
        });
        return;
      }
      if (PROJECTS.some(function (p) { return p.id === slug; })) {
        currentProjectId = slug;
        var hasPreRendered = isInitial &&
          document.getElementById('view-project') &&
          document.getElementById('view-project').classList.contains('active') &&
          document.getElementById('projectBodyContent') &&
          document.getElementById('projectBodyContent').children.length > 0;
        switchView('project', null, hasPreRendered ? null : function () { renderProjectDetail(slug); }, {
          skipHash: true,
          instant: !!isInitial,
          projectId: slug
        });
        return;
      }
    }
    if (pathname === '/about') {
      switchView('about', null, null, { skipHash: true, instant: !!isInitial });
      return;
    }
    if (pathname === '/works') {
      switchView('works', null, null, { skipHash: true, instant: !!isInitial });
      return;
    }
    if (pathname === '/services') {
      switchView('services', null, null, { skipHash: true, instant: !!isInitial });
      return;
    }
    if (pathname === '/contact') {
      switchView('contact', null, null, { skipHash: true, instant: !!isInitial });
      return;
    }
    switchView('home', null, null, { skipHash: true, instant: !!isInitial });
  }

  /* ========================================================================
     10. EVENT DELEGATION & PONTIANAK CLOCK (VISIBILITY-AWARE)
     ======================================================================== */
  function initInteractions() {
    window.addEventListener('scroll', scheduleNavbarSync, { passive: true });
    window.addEventListener('resize', scheduleNavbarSync, { passive: true });
    window.addEventListener('hashchange', function () { routeFromLocation(false); });
    window.addEventListener('popstate', function () { routeFromLocation(false); });

    /* Project card subtle halftone pointer glow (desktop mouse only) */
    var activeFrame = null;
    var pointerRaf = false;
    var lastX = 0;
    var lastY = 0;
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var card = e.target && e.target.closest ? e.target.closest('.project-card') : null;
      if (!card) {
        if (activeFrame) {
          var prevCard = activeFrame.closest('.project-card');
          if (prevCard) prevCard.classList.remove('has-cursor');
          activeFrame = null;
        }
        return;
      }
      var frame = card.querySelector('.ph-img');
      if (!frame) return;
      if (activeFrame && activeFrame !== frame) {
        var oldCard = activeFrame.closest('.project-card');
        if (oldCard) oldCard.classList.remove('has-cursor');
      }
      activeFrame = frame;
      card.classList.add('has-cursor');
      lastX = e.clientX;
      lastY = e.clientY;
      if (!pointerRaf) {
        pointerRaf = true;
        requestAnimationFrame(function () {
          pointerRaf = false;
          if (!activeFrame) return;
          var rect = activeFrame.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            activeFrame.style.setProperty('--mx', (lastX - rect.left).toFixed(1) + 'px');
            activeFrame.style.setProperty('--my', (lastY - rect.top).toFixed(1) + 'px');
          }
        });
      }
    }, { passive: true });

    var preEl = document.getElementById('rekan-preloader');
    if (preEl) {
      preEl.addEventListener('click', function () {
        finishPreloaderImmediately();
        runHeroTypewriter(true);
      });
    }

    document.addEventListener('click', function (e) {
      var actEl = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
      if (!actEl) return;
      var action = actEl.getAttribute('data-action');

      if (action === 'go-home') {
        e.preventDefault();
        switchView('home');
      } else if (action === 'back-all-work') {
        e.preventDefault();
        if (isFileProtocol && !document.getElementById('view-works')) switchView('home', 'karya');
        else switchView('works');
      } else if (action === 'nav-scroll') {
        e.preventDefault();
        var targetSec = actEl.getAttribute('data-target');
        if (isFileProtocol && !document.getElementById('view-works') && (targetSec === 'karya' || targetSec === 'layanan' || targetSec === 'kontak')) {
          switchView('home', targetSec);
        } else if (targetSec === 'karya') switchView('works');
        else if (targetSec === 'layanan') switchView('services');
        else if (targetSec === 'kontak') switchView('contact');
        else switchView('home', targetSec);
      } else if (action === 'open-about') {
        e.preventDefault();
        switchView('about');
      } else if (action === 'open-project') {
        e.preventDefault();
        var pid = actEl.getAttribute('data-project-id');
        if (PROJECTS.some(function (p) { return p.id === pid; })) {
          switchView('project', null, function () { renderProjectDetail(pid); }, { projectId: pid });
        }
      } else if (action === 'toggle-mobile') {
        var drawer = document.getElementById('mobileDrawer');
        if (drawer) {
          var willOpen = !drawer.classList.contains('open');
          drawer.classList.toggle('open', willOpen);
          actEl.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        }
      } else if (action === 'set-lang') {
        var nextLang = actEl.getAttribute('data-lang') === 'en' ? 'en' : 'id';
        if (nextLang === currentLang) return;
        currentLang = nextLang;
        applyTranslations();
        renderProjectsGrid();
        renderArchiveServicesFaq();
        if (currentView === 'project') renderProjectDetail(currentProjectId);
        runHeroTypewriter(true);
      } else if (action === 'toggle-hero-video') {
        var v = document.getElementById('heroVideoEl');
        var playTxt = document.getElementById('heroPlayTxt');
        if (!v) return;
        if (v.paused) {
          heroUserPaused = false;
          v.muted = true;
          var pr = v.play();
          if (playTxt) playTxt.textContent = t('hud_pause');
          if (pr && typeof pr.catch === 'function') {
            pr.catch(function (err) {
              reportNonFatal('VideoPlay', err);
              if (playTxt) playTxt.textContent = t('hud_play');
            });
          }
        } else {
          heroUserPaused = true;
          v.pause();
          if (playTxt) playTxt.textContent = t('hud_play');
        }
      } else if (action === 'toggle-faq') {
        var item = actEl.parentElement;
        if (!item) return;
        var isOpen = item.classList.toggle('open');
        actEl.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeMobileDrawer(true);
        return;
      }
      if (e.key === ' ') {
        var link = e.target && e.target.closest ? e.target.closest('[data-action="open-project"]') : null;
        if (link) {
          e.preventDefault();
          link.click();
        }
      }
    });
  }

  function tickPontianakClock() {
    var formatted = '';
    try {
      formatted = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Pontianak',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(new Date()) + ' WIB';
    } catch (err) {
      reportNonFatal('ClockIntl', err);
      var utcMs = Date.now() + (7 * 3600 * 1000);
      var d = new Date(utcMs);
      formatted =
        String(d.getUTCHours()).padStart(2, '0') + ':' +
        String(d.getUTCMinutes()).padStart(2, '0') + ':' +
        String(d.getUTCSeconds()).padStart(2, '0') + ' WIB';
    }
    var c1 = document.getElementById('wibClock');
    var c2 = document.getElementById('heroTimecode');
    if (c1) c1.textContent = formatted;
    if (c2) c2.textContent = formatted;
  }

  /* ========================================================================
     11. BOOTSTRAP
     ======================================================================== */
  applyTranslations();
  renderClientMarquee();
  renderProjectsGrid();
  renderArchiveServicesFaq();
  initInteractions();
  routeFromLocation(true);
  if (currentView === 'home') renderHeroShowreel();
  isInitialBootstrap = false;
  tickPontianakClock();

  setInterval(function () {
    if (!document.hidden) tickPontianakClock();
  }, 1000);

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      tickPontianakClock();
      resumeHeroVideoIfNeeded();
    }
  });

  runStudioPreloader();
})();
