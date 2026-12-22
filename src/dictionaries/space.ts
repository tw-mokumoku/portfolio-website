export type SpacePanelId =
  | "presence"
  | "about"
  | "works"
  | "skills"
  | "path"
  | "connect";

export type WorkCategory = "games" | "video" | "music" | "web";

export type SpaceDict = {
  brand: string;
  langSwitch: { ja: string; en: string };
  nav: Record<SpacePanelId, { label: string; short: string }>;
  presence: {
    name: string;
    reading: string;
    role: string;
    line: string;
    ctaWorks: string;
    ctaConnect: string;
  };
  about: {
    paras: string[];
  };
  works: {
    filters: Record<"all" | WorkCategory, string>;
    items: {
      id: string;
      category: WorkCategory;
      title: string;
      period: string;
      concept: string;
      href: string;
      image: string;
      external?: boolean;
    }[];
  };
  skills: {
    groups: {
      title: string;
      items: { name: string; src?: string }[];
    }[];
  };
  path: {
    entries: {
      id: string;
      org: string;
      period: string;
      role: string;
      points: string[];
      image?: string;
    }[];
  };
  connect: {
    links: {
      label: string;
      href: string;
      note?: string;
      mark: string;
      /** Optional brand glyph under public/ */
      icon?: string;
    }[];
  };
  audio: {
    enter: string;
    enterHint: string;
    musicOn: string;
    musicOff: string;
    sfxOn: string;
    sfxOff: string;
    playlist: string;
    close: string;
  };
};

/** Full skill inventory from production SkillCards (+ Neon). Shared ja/en. */
const SPACE_SKILL_GROUPS: SpaceDict["skills"]["groups"] = [
  {
    title: "Front",
    items: [
      { name: "Next.js", src: "/root/skill_cards/nextjs-logo.svg" },
      { name: "React", src: "/root/skill_cards/React-logo.svg" },
      { name: "TypeScript", src: "/root/skill_cards/typescript-logo.png" },
      { name: "JavaScript", src: "/root/skill_cards/javascript-logo.png" },
      { name: "HTML5", src: "/root/skill_cards/html-logo.png" },
      { name: "CSS", src: "/root/skill_cards/css-logo.png" },
      { name: "Tailwind CSS", src: "/root/skill_cards/tailwind-logo.png" },
      { name: "Bootstrap", src: "/root/skill_cards/bootstrap-logo.png" },
      { name: "Framer Motion", src: "/root/skill_cards/framermotion-logo.svg" },
      { name: "GSAP", src: "/root/skill_cards/gsap-logo.svg" },
      { name: "shadcn", src: "/root/skill_cards/shadcn-logo.png" },
      { name: "Redux", src: "/root/skill_cards/redux-logo.png" },
      { name: "Axios", src: "/root/skill_cards/axios-logo.png" },
      { name: "i18next", src: "/root/skill_cards/i18next-logo.png" },
      { name: "Open Graph", src: "/root/skill_cards/opengraph-logo.svg" },
      { name: "Vue" },
      { name: "Nuxt" },
      { name: "Three.js" },
      { name: "WordPress" },
    ],
  },
  {
    title: "Mobile",
    items: [
      { name: "Expo", src: "/root/skill_cards/eas-logo.png" },
      { name: "EAS", src: "/root/skill_cards/eas-logo.png" },
      { name: "React Native", src: "/root/skill_cards/React-logo.svg" },
      { name: "React Navigation", src: "/root/skill_cards/react-navigation-logo.png" },
      { name: "React Native Paper", src: "/root/skill_cards/react-native-paper-logo.jpg" },
      { name: "Google Play Console", src: "/root/skill_cards/google-play-console-logo.png" },
      { name: "RevenueCat", src: "/root/skill_cards/revenuecat-logo.png" },
    ],
  },
  {
    title: "Back / Lang",
    items: [
      { name: "Node.js", src: "/root/skill_cards/nodejs-logo.png" },
      { name: "npm", src: "/root/skill_cards/npm-logo.png" },
      { name: "Java", src: "/root/skill_cards/java-logo.svg" },
      { name: "Python", src: "/root/skill_cards/python-logo.png" },
      { name: "C", src: "/root/skill_cards/c-logo.png" },
      { name: "C++", src: "/root/skill_cards/c++-logo.png" },
      { name: "C#", src: "/root/skill_cards/csharp-logo.png" },
      { name: ".NET", src: "/root/skill_cards/dotnet-logo.png" },
      { name: "PostgreSQL", src: "/root/skill_cards/postgresql-logo.png" },
      { name: "Neon", src: "/Neon-Logo-500.webp" },
      { name: "Swagger", src: "/root/skill_cards/swagger-logo.png" },
      { name: "Postman", src: "/root/skill_cards/postman-logo.svg" },
      { name: "Faker", src: "/root/skill_cards/faker-logo.png" },
      { name: "Spring Boot" },
      { name: "MyBatis" },
      { name: "Docker" },
    ],
  },
  {
    title: "Cloud / Infra",
    items: [
      { name: "AWS Lambda", src: "/root/skill_cards/lambda-logo.png" },
      { name: "AWS API Gateway", src: "/root/skill_cards/apigateway-logo.png" },
      { name: "AWS Route53", src: "/root/skill_cards/route53-logo.png" },
      { name: "AWS EC2", src: "/root/skill_cards/ec2-logo.png" },
      { name: "AWS RDS", src: "/root/skill_cards/rds-logo.svg" },
      { name: "AWS Lightsail", src: "/root/skill_cards/lightsail-logo.png" },
      { name: "Nginx", src: "/root/skill_cards/nginx-logo.svg" },
      { name: "Vercel", src: "/root/skill_cards/vercel-logo.png" },
      { name: "Heroku", src: "/root/skill_cards/heroku-logo.svg" },
      { name: "GitHub", src: "/root/skill_cards/github-logo.webp" },
      { name: "AWS ECS" },
      { name: "CI/CD" },
    ],
  },
  {
    title: "Ops / Craft",
    items: [
      { name: "Cursor", src: "/root/skill_cards/cursor-logo.png" },
      { name: "ESLint", src: "/root/skill_cards/eslint-logo.png" },
      { name: "Active Directory", src: "/root/skill_cards/activedirectory-logo.svg" },
      { name: "PowerShell", src: "/root/skill_cards/powershell-logo.png" },
      { name: "VMware Horizon", src: "/root/skill_cards/vmwarehorizon-logo.png" },
      { name: "TeraTerm", src: "/root/skill_cards/teraterm-logo.png" },
      { name: "Draw.io", src: "/root/skill_cards/drawio-logo.svg" },
      { name: "Blender" },
    ],
  },
];

export const spaceJa: SpaceDict = {
  brand: "mk-mokumoku",
  langSwitch: { ja: "日本語", en: "English" },
  nav: {
    presence: { label: "Home", short: "ホーム" },
    about: { label: "About", short: "自己紹介" },
    works: { label: "Works", short: "作品集" },
    skills: { label: "Skills", short: "技術" },
    path: { label: "Path", short: "経歴" },
    connect: { label: "Connect", short: "連絡先" },
  },
  presence: {
    name: "渡邊 琢資",
    reading: "Takushi Watanabe",
    role: "Full-Stack Engineer",
    line: "Webサービスやゲーム、音楽を聴いて\nひと息つける場所をつくっています。",
    ctaWorks: "作品を見る",
    ctaConnect: "連絡する",
  },
  about: {
    paras: [
      "子どもの頃から、ものを組み立てるのが好きでした。ゲーム制作の専門学校でプログラミングに出会い、ソフトウェアやアプリの開発を経て、今はWebを中心に活動しています。",
      "個人でサービスを立ち上げたときは、画面づくりからAPIやデータベースの設計、SEO、収益化まで一人で手がけました。",
      "画面をつくるときは、見た目の美しさと、迷わず気持ちよく使えることの両方を大切にしています。",
    ],
  },
  works: {
    filters: { all: "すべて", games: "ゲーム", video: "映像", music: "音楽", web: "Web・アプリ" },
    items: [
      {
        id: "bokushu",
        category: "games",
        title: "墨守絵巻",
        period: "2026 –",
        concept: "墨絵の世界で拠点を守り合うレーンバトル。負けても学びが残り、少しずつ押し返せるようになる。",
        href: "/bokushu",
        image: "/space/bokushu.webp",
      },
      {
        id: "kageeshi",
        category: "games",
        title: "影絵師",
        period: "2026 –",
        concept: "灯籠の庭で影を育てて合成し、ボスに挑むブラウザゲーム。",
        href: "/kageeshi",
        image: "/space/kageeshi.webp",
      },
      {
        id: "happy-talk",
        category: "video",
        title: "なぜ、幸せな話をすると、ひとりになるのか",
        period: "2026",
        concept: "楽しかった話が、なぜか盛り上がらない。実験や昔の物語から理由を探す、夜の切り絵の解説映像（23分）。",
        href: "/films/happy-talk",
        image: "/space/film-happy.webp",
      },
      {
        id: "ai-label",
        category: "video",
        title: "なぜ、AIが作ったとわかると急につまらなく感じるのか",
        period: "2026",
        concept: "同じ作品でも「AI生成」の名札で見え方が変わる。作品と名札の心理学を描いた解説映像（16分）。",
        href: "/films/ai-label",
        image: "/space/film-ai.webp",
      },
      {
        id: "short-sea",
        category: "video",
        title: "旅行の写真を見せたら、駅前の工事に負けた",
        period: "2026",
        concept: "楽しかった旅行の話が、駅前の工事の話に負ける。本編へつながるショート（52秒）。",
        href: "/films/short-sea",
        image: "/space/short-sea.webp",
      },
      {
        id: "short-reply",
        category: "video",
        title: "悩みを打ち明けたら、完璧な返事が来た",
        period: "2026",
        concept: "書いたのがAIだと知ると、届いた返事は何が変わるのか。ショート（45秒）。",
        href: "/films/short-reply",
        image: "/space/short-reply.webp",
      },
      {
        id: "chill",
        category: "music",
        title: "MK Chill",
        period: "2024 –",
        concept: "集中とリラックスのための Lo-fi ミュージック空間。",
        href: "/chill",
        image: "/space/chill.webp",
      },
      {
        id: "kawaii",
        category: "music",
        title: "MK Kawaii",
        period: "2024 –",
        concept: "かわいいムードのミュージック空間。雰囲気ごとに曲とビジュアルが切り替わる。",
        href: "/kawaii",
        image: "/space/kawaii.webp",
      },
      {
        id: "wiki",
        category: "web",
        title: "wiki.mk-mokumoku.fyi",
        period: "2026 –",
        concept: "学んだこと・知識を Markdown で積む個人Wiki。",
        href: "https://wiki.mk-mokumoku.fyi",
        image: "/space/wiki-mk.png",
        external: true,
      },
      {
        id: "bar-wiki",
        category: "web",
        title: "Beyond All Reason Wiki",
        period: "2025 –",
        concept: "BAR 向けのユニット／戦略／ビルドプランナー。キャンバスで作戦を組める。",
        href: "https://beyond-all-reason-wiki.vercel.app/",
        image: "/space/bar-wiki.png",
        external: true,
      },
      {
        id: "lifeline",
        category: "web",
        title: "Lifeline",
        period: "2024",
        concept: "集中習慣で「できる」を増やすアプリ。",
        href: "https://qiita.com/mk-mokumoku/items/0695081d892a8e175995",
        image: "/lifeline_featureGraphics.png",
        external: true,
      },
      {
        id: "portfolio1",
        category: "web",
        title: "Discord board",
        period: "初期",
        concept: "公開実験としての Discord サーバー掲示板。",
        href: "https://github.com/tw-mokumoku/portfolio1",
        image: "/space/board.webp",
        external: true,
      },
    ],
  },
  skills: {
    groups: SPACE_SKILL_GROUPS,
  },
  path: {
    entries: [
      {
        id: "sharedine",
        org: "株式会社シェアダイン",
        period: "2026.06 – 現在",
        role: "フルスタックエンジニア",
        points: [
          "事業者向け画面とシェフ向け画面を主に担当",
          "Web のフロントから裏側まで一貫して開発",
        ],
        image: "/space/sharedine-og.jpg",
      },
      {
        id: "kokoro-sync",
        org: "株式会社心SYNC",
        period: "2025.08 – 2026.02",
        role: "正社員（退職）",
        points: [
          "外資系Web開発案件。Nuxt·Vue·React / Spring Boot / Docker·ECS",
          "フロント 142 PR（131 merge）",
        ],
        image: "/space/kokorosync-logo.jpg",
      },
      {
        id: "freelance",
        org: "個人事業主",
        period: "2023.06 – 2025.02",
        role: "Web受託 · 指導",
        points: [
          "名簿DX、WordPress、Three.js",
          "非エンジニア2名を6ヶ月でWebアプリ自力構築まで",
        ],
        image: "/hoodCat.png",
      },
      {
        id: "priority",
        org: "プライオリティーコンサルティング",
        period: "2022.01 – 2023.05",
        role: "防衛省内部部局 · 基盤",
        points: ["PowerShell自動化、VMware Horizon、WSUS"],
        image: "/space/mod-sns-card.png",
      },
    ],
  },
  connect: {
    links: [
      {
        label: "GitHub",
        href: "https://github.com/tw-mokumoku",
        note: "tw-mokumoku",
        mark: "GH",
        icon: "/music/ui/github_icon.svg",
      },
      {
        label: "Qiita",
        href: "https://qiita.com/mk-mokumoku",
        note: "mk-mokumoku",
        mark: "Qi",
        icon: "/root/tech_logos/icon_button/qiita_logo.png",
      },
      {
        label: "LinkedIn",
        href: "https://www.linkedin.com/in/%E6%B8%A1%E9%82%8A-%E7%90%A2%E8%B3%87-731b63327/",
        mark: "in",
        icon: "/space/icon-linkedin.svg",
      },
      {
        label: "X",
        href: "https://x.com/mk_mokumoku",
        note: "@mk_mokumoku",
        mark: "X",
        icon: "/music/ui/x.svg",
      },
      {
        label: "Discord",
        href: "https://discord.gg/BF6z7Dw9",
        mark: "Dc",
        icon: "/music/ui/discord_icon.svg",
      },
      {
        label: "Email",
        href: "mailto:takushi.watanabe.work@gmail.com",
        note: "work mail",
        mark: "@",
        icon: "/space/icon-mail.svg",
      },
      {
        label: "ご意見箱",
        href: "/goikenbako",
        note: "anonymous box",
        mark: "箱",
        icon: "/space/icon-box.svg",
      },
    ],
  },
  audio: {
    enter: "はいる",
    enterHint: "タップで音楽が流れはじめます",
    musicOn: "Music",
    musicOff: "Music off",
    sfxOn: "SFX",
    sfxOff: "SFX off",
    playlist: "Playlist",
    close: "閉じる",
  },
};

export const spaceEn: SpaceDict = {
  brand: "mk-mokumoku",
  langSwitch: { ja: "日本語", en: "English" },
  nav: {
    presence: { label: "Home", short: "ホーム" },
    about: { label: "About", short: "自己紹介" },
    works: { label: "Works", short: "作品集" },
    skills: { label: "Skills", short: "技術" },
    path: { label: "Path", short: "経歴" },
    connect: { label: "Connect", short: "連絡先" },
  },
  presence: {
    name: "Takushi Watanabe",
    reading: "渡邊 琢資",
    role: "Full-Stack Engineer",
    line: "I build web apps, browser games, and quiet spaces to listen to music.",
    ctaWorks: "View work",
    ctaConnect: "Get in touch",
  },
  about: {
    paras: [
      "I’ve loved putting things together since I was a kid. I learned to code at a game development school, worked on software and mobile apps, and now focus on the web.",
      "I’ve built and launched a service on my own, from designing the interface, APIs, and database to working out how people would find it and how it could earn money.",
      "I care about how an interface looks and how easy it is to find your way around.",
    ],
  },
  works: {
    filters: { all: "All", games: "Games", video: "Films", music: "Music", web: "Web & Apps" },
    items: [
      {
        id: "bokushu",
        category: "games",
        title: "Bokushu Emaki",
        period: "2026 –",
        concept: "A two-base lane battler painted in sumi-e. Losses still teach you something, and you push a little further each run.",
        href: "/bokushu",
        image: "/space/bokushu.webp",
      },
      {
        id: "kageeshi",
        category: "games",
        title: "Kageeshi",
        period: "2026 –",
        concept: "A browser game: grow shadows in a lantern garden, fuse them, and send them against bosses.",
        href: "/kageeshi",
        image: "/space/kageeshi.webp",
      },
      {
        id: "happy-talk",
        category: "video",
        title: "Why Do Happy Stories Leave Us Alone?",
        period: "2026",
        concept: "A fun story somehow falls flat. A 23-minute explainer in night cut-outs that looks for the reason in experiments and old tales (Japanese).",
        href: "/films/happy-talk",
        image: "/space/film-happy.webp",
      },
      {
        id: "ai-label",
        category: "video",
        title: "Why Does Art Feel Duller Once We Know AI Made It?",
        period: "2026",
        concept: "The same work looks different once it wears an \"AI-generated\" label. A 16-minute explainer on works and labels (Japanese).",
        href: "/films/ai-label",
        image: "/space/film-ai.webp",
      },
      {
        id: "short-sea",
        category: "video",
        title: "My Travel Photos Lost to the Roadworks",
        period: "2026",
        concept: "A happy travel story loses to talk about roadworks. A Short that leads into the film (52 s, Japanese).",
        href: "/films/short-sea",
        image: "/space/short-sea.webp",
      },
      {
        id: "short-reply",
        category: "video",
        title: "I Shared a Worry and Got a Perfect Reply",
        period: "2026",
        concept: "What changes when you learn an AI wrote the reply? A Short (45 s, Japanese).",
        href: "/films/short-reply",
        image: "/space/short-reply.webp",
      },
      {
        id: "chill",
        category: "music",
        title: "MK Chill",
        period: "2024 –",
        concept: "A Lo-fi music space for focus and ease.",
        href: "/chill",
        image: "/space/chill.webp",
      },
      {
        id: "kawaii",
        category: "music",
        title: "MK Kawaii",
        period: "2024 –",
        concept: "A kawaii music room — moods switch tracks and visuals.",
        href: "/kawaii",
        image: "/space/kawaii.webp",
      },
      {
        id: "wiki",
        category: "web",
        title: "wiki.mk-mokumoku.fyi",
        period: "2026 –",
        concept: "A personal wiki of notes in Markdown.",
        href: "https://wiki.mk-mokumoku.fyi",
        image: "/space/wiki-mk.png",
        external: true,
      },
      {
        id: "bar-wiki",
        category: "web",
        title: "Beyond All Reason Wiki",
        period: "2025 –",
        concept: "Units, strategies, and a canvas build planner for BAR.",
        href: "https://beyond-all-reason-wiki.vercel.app/",
        image: "/space/bar-wiki.png",
        external: true,
      },
      {
        id: "lifeline",
        category: "web",
        title: "Lifeline",
        period: "2024",
        concept: "Focus habits that grow what you can do.",
        href: "https://qiita.com/mk-mokumoku/items/0695081d892a8e175995",
        image: "/lifeline_featureGraphics.png",
        external: true,
      },
      {
        id: "portfolio1",
        category: "web",
        title: "Discord board",
        period: "Early",
        concept: "An early public Discord bulletin-board experiment.",
        href: "https://github.com/tw-mokumoku/portfolio1",
        image: "/space/board.webp",
        external: true,
      },
    ],
  },
  skills: {
    groups: SPACE_SKILL_GROUPS,
  },
  path: {
    entries: [
      {
        id: "sharedine",
        org: "SHAREDINE Inc.",
        period: "2026.06 – Present",
        role: "Full-stack engineer",
        points: [
          "Mainly business-facing and chef-facing screens",
          "End-to-end web work across front and back",
        ],
        image: "/space/sharedine-og.jpg",
      },
      {
        id: "kokoro-sync",
        org: "Kokoro SYNC Inc.",
        period: "2025.08 – 2026.02",
        role: "Full-time (left)",
        points: [
          "Foreign-affiliated web work. Nuxt·Vue·React / Spring / Docker·ECS",
          "142 frontend PRs (131 merged)",
        ],
        image: "/space/kokorosync-logo.jpg",
      },
      {
        id: "freelance",
        org: "Freelance",
        period: "2023.06 – 2025.02",
        role: "Web · teaching",
        points: [
          "Roster DX, WordPress, Three.js",
          "Coached two non-engineers to ship in 6 months",
        ],
        image: "/hoodCat.png",
      },
      {
        id: "priority",
        org: "Priority Consulting",
        period: "2022.01 – 2023.05",
        role: "MOD bureau · platform",
        points: ["PowerShell automation, VMware Horizon, WSUS"],
        image: "/space/mod-sns-card.png",
      },
    ],
  },
  connect: {
    links: [
      {
        label: "GitHub",
        href: "https://github.com/tw-mokumoku",
        note: "tw-mokumoku",
        mark: "GH",
        icon: "/music/ui/github_icon.svg",
      },
      {
        label: "Qiita",
        href: "https://qiita.com/mk-mokumoku",
        note: "mk-mokumoku",
        mark: "Qi",
        icon: "/root/tech_logos/icon_button/qiita_logo.png",
      },
      {
        label: "LinkedIn",
        href: "https://www.linkedin.com/in/%E6%B8%A1%E9%82%8A-%E7%90%A2%E8%B3%87-731b63327/",
        mark: "in",
        icon: "/space/icon-linkedin.svg",
      },
      {
        label: "X",
        href: "https://x.com/mk_mokumoku",
        note: "@mk_mokumoku",
        mark: "X",
        icon: "/music/ui/x.svg",
      },
      {
        label: "Discord",
        href: "https://discord.gg/BF6z7Dw9",
        mark: "Dc",
        icon: "/music/ui/discord_icon.svg",
      },
      {
        label: "Email",
        href: "mailto:takushi.watanabe.work@gmail.com",
        note: "work mail",
        mark: "@",
        icon: "/space/icon-mail.svg",
      },
      {
        label: "Opinion box",
        href: "/goikenbako",
        note: "anonymous box",
        mark: "Box",
        icon: "/space/icon-box.svg",
      },
    ],
  },
  audio: {
    enter: "Enter",
    enterHint: "Tap to start the playlist",
    musicOn: "Music",
    musicOff: "Music off",
    sfxOn: "SFX",
    sfxOff: "SFX off",
    playlist: "Playlist",
    close: "Close",
  },
};

export const getSpaceDict = (lang: "ja" | "en"): SpaceDict =>
  lang === "ja" ? spaceJa : spaceEn;
