import type { Locale } from "@/i18n/config";

// Mapa del sitio nuevo. Define el menú, las direcciones y qué páginas del sitio
// viejo (WordPress) se juntan en cada página nueva. Ver docs/mapa-del-sitio.md.
//
// Las direcciones (slug) son iguales en los 4 idiomas: /en/membership, /es/membership...
// Los títulos y descripciones sí van en cada idioma.

export type Localized = Record<Locale, string>;

/**
 * Quién puede ver una página restringida. Se entra con el correo registrado + un código (ver docs/arquitectura.md).
 * - members: miembros de la ICF (el nivel de acceso puede variar según el tipo de membresía)
 * - icdc-alumni: personas que tomaron el ICDC
 * - association-reps: representantes de asociaciones nacionales o regionales
 */
export type Access = "members" | "icdc-alumni" | "association-reps";

export type SitePage = {
  slug: string;
  title: Localized;
  summary: Localized;
  /** Páginas del sitio actual cuyo contenido se pasará aquí (rutas de icfconnect.net). */
  oldUrls: string[];
  /** Se actualizará sola con la base de miembros. */
  auto?: boolean;
  /** Página restringida: solo para este grupo. Sin valor = pública. */
  access?: Access;
  /** Tiene un formulario cuyas respuestas van a la base de datos. */
  form?: boolean;
  /** Subpágina de otra página de la misma sección (p. ej. Inscripción dentro de ICDC): en el menú va debajo de ella. */
  parent?: string;
  /** Nombre corto para el menú (si no, el título). */
  navTitle?: Localized;
};

export type SiteSection = SitePage & {
  /** false = no aparece en el menú principal (por ejemplo, páginas legales). */
  inNav: boolean;
  children: SitePage[];
};

const P = (
  slug: string, title: Localized, summary: Localized, oldUrls: string[],
  extra: Pick<SitePage, "auto" | "access" | "form" | "parent" | "navTitle"> = {},
): SitePage => ({ slug, title, summary, oldUrls, ...extra });

export const siteMap: SiteSection[] = [
  {
    slug: "about",
    inNav: true,
    title: { en: "About ICF", es: "Sobre la ICF", ru: "О ICF", zh: "关于ICF" },
    summary: {
      en: "A worldwide fellowship of camp professionals, founded in 1987 with the vision of a better world through outdoor experience.",
      es: "Una comunidad mundial de profesionales de campamentos, fundada en 1987 con la visión de un mundo mejor a través de la experiencia al aire libre.",
      ru: "Всемирное содружество специалистов лагерей, основанное в 1987 году с мечтой о лучшем мире через опыт на природе.",
      zh: "一个全球营地专业人士的联谊组织，成立于1987年，愿景是通过户外体验创造更美好的世界。",
    },
    oldUrls: ["/about-icf/"],
    children: [
      P("who-we-are",
        { en: "Who we are", es: "Quiénes somos", ru: "Кто мы", zh: "我们是谁" },
        { en: "Our mission, objectives and the people behind ICF.", es: "Nuestra misión, objetivos y las personas detrás de la ICF.", ru: "Наша миссия, цели и люди, стоящие за ICF.", zh: "我们的使命、目标以及ICF背后的人们。" },
        ["/about-icf/"]),
      P("history",
        { en: "History & the butterfly", es: "Historia y la mariposa", ru: "История и бабочка", zh: "历史与蝴蝶标志" },
        { en: "How ICF began and the story of our butterfly logo.", es: "Cómo nació la ICF y la historia de nuestro logo de la mariposa.", ru: "Как появилась ICF и история нашего логотипа-бабочки.", zh: "ICF的起源以及蝴蝶标志的故事。" },
        ["/about-icf/history/", "/about-icf/history/icf-butterfly-logo-history-use/", "/camp-resources/the-tale-of-a-butterfly/"]),
      P("board",
        { en: "Board & governance", es: "Consejo y gobierno", ru: "Правление и управление", zh: "理事会与治理" },
        { en: "The current ICF Board, how it is elected and how to nominate.", es: "El consejo actual de la ICF, cómo se elige y cómo postular candidatos.", ru: "Действующее правление ICF, порядок выборов и выдвижения кандидатов.", zh: "现任ICF理事会、选举方式以及如何提名。" },
        ["/about-icf/governance/", "/about-icf/governance/the-2026-2029-icf-board/", "/about-icf/governance/building-a-board-for-icf/", "/about-icf/governance/nomination-form-for-elected-position/"]),
      P("volunteers",
        { en: "Volunteer with ICF", es: "Voluntariado", ru: "Волонтёрство", zh: "成为志愿者" },
        { en: "Open volunteer positions and how to apply.", es: "Puestos de voluntariado abiertos y cómo postularte.", ru: "Открытые волонтёрские позиции и как подать заявку.", zh: "开放的志愿者职位及申请方式。" },
        ["/about-icf/volunteers/", "/about-icf/volunteers/volunteer-positions/", "/about-icf/volunteers/communications-volunteer/", "/about-icf/volunteers/form-for-appointed-positions-on-icf-board/"]),
      P("annual-report",
        { en: "Annual report", es: "Informe anual", ru: "Годовой отчёт", zh: "年度报告" },
        { en: "What ICF achieved each year.", es: "Lo que la ICF logró cada año.", ru: "Чего ICF достигла за год.", zh: "ICF每年的成果。" },
        ["/about-icf/annual-report/"]),
      P("for-parents",
        { en: "For parents", es: "Para madres y padres", ru: "Для родителей", zh: "致家长" },
        { en: "Why camp matters and how to choose one.", es: "Por qué importan los campamentos y cómo elegir uno.", ru: "Почему лагерь важен и как его выбрать.", zh: "营地为何重要以及如何选择营地。" },
        ["/parents/"]),
    ],
  },
  {
    slug: "programs",
    inNav: true,
    title: { en: "Programs", es: "Programas", ru: "Программы", zh: "项目" },
    summary: {
      en: "Congresses, training, online learning and recognition for the camping community worldwide.",
      es: "Congresos, formación, aprendizaje en línea y reconocimientos para la comunidad de campamentos en todo el mundo.",
      ru: "Конгрессы, обучение, онлайн-занятия и награды для лагерного сообщества по всему миру.",
      zh: "为全球营地社区提供大会、培训、在线学习和表彰。",
    },
    oldUrls: ["/icf-programs/"],
    children: [
      P("congress",
        { en: "International Camping Congress", es: "Congreso Internacional de Campamentos", ru: "Международный конгресс лагерей", zh: "国际营地大会" },
        { en: "Our signature gathering, held every three years in a different country. Next: Querétaro, Mexico, 2029.", es: "Nuestro encuentro principal, cada tres años en un país distinto. Próximo: Querétaro, México, 2029.", ru: "Наше главное событие — раз в три года в новой стране. Следующий: Керетаро, Мексика, 2029.", zh: "我们的标志性盛会，每三年在不同国家举办。下一届：2029年墨西哥克雷塔罗。" },
        [
          "/icf-programs/icf-congresses/", "/icf-programs/icf-congresses/icc2026-information/", "/icf-programs/icf-congresses/why-host-an-icf-event/",
          "/icf-programs/icf-congresses/congresses/", "/icf-programs/icf-congresses/congresses/2017-icf-congress/",
          "/icf-programs/icf-congresses/congresses/2014-icf-congress/", "/icf-programs/icf-congresses/congresses/2011-icf-congress/",
          "/icf-programs/icf-congresses/congresses/2008-icf-congress/", "/icf-programs/icf-congresses/congresses/2005-icf-congress/",
          "/icf-programs/icf-congresses/congresses/2003-icf-congress/", "/icf-media/icf-photos/icf-congresses/",
        ]),
      P("icdc",
        { en: "International Camp Director Course", es: "Curso Internacional de Directores de Campamento", ru: "Международный курс директоров лагерей", zh: "国际营地主任课程" },
        { en: "Recognized professional training for experienced camp leaders, offered in several countries each year.", es: "Formación profesional reconocida para líderes de campamento con experiencia, en varios países cada año.", ru: "Признанное профессиональное обучение для опытных руководителей лагерей, ежегодно в разных странах.", zh: "面向资深营地领导者的专业认证培训，每年在多个国家开展。" },
        ["/icf-programs/international-camp-director-course/", "/icf-programs/international-camp-director-course/previous-icdcs/", "/international-camp-director-trainer-course/", "/icf-media/icf-photos/icdc-courses/"]),
      P("icdc-registration",
        { en: "ICDC registration", es: "Inscripción al ICDC", ru: "Регистрация на ICDC", zh: "ICDC报名" },
        { en: "Sign up for an upcoming International Camp Director Course.", es: "Inscríbete en un próximo Curso Internacional de Directores de Campamento.", ru: "Запишитесь на ближайший Международный курс директоров лагерей.", zh: "报名参加即将举办的国际营地主任课程。" },
        [], { form: true, parent: "icdc", navTitle: { en: "Registration", es: "Inscripción", ru: "Регистрация", zh: "报名" } }),
      P("icdc-alumni",
        { en: "ICDC alumni community", es: "Comunidad de alumni del ICDC", ru: "Сообщество выпускников ICDC", zh: "ICDC校友社区" },
        { en: "A private space for ICDC graduates to stay in touch, share resources and keep learning.", es: "Un espacio privado para que quienes cursaron el ICDC sigan en contacto, compartan recursos y sigan aprendiendo.", ru: "Закрытое пространство, где выпускники ICDC общаются, делятся материалами и продолжают учиться.", zh: "ICDC毕业生的专属空间，保持联系、分享资源并持续学习。" },
        [], { access: "icdc-alumni", parent: "icdc", navTitle: { en: "Alumni community", es: "Comunidad de alumni", ru: "Сообщество выпускников", zh: "校友社区" } }),
      P("icdc-alumni-search",
        { en: "Find an ICDC graduate", es: "Busca a un egresado del ICDC", ru: "Найти выпускника ICDC", zh: "查找ICDC结业学员" },
        { en: "Check who has completed the ICDC or Train the Trainers, or verify a certificate number.", es: "Consulta quién completó el ICDC o Train the Trainers, o verifica un número de certificado.", ru: "Узнайте, кто прошёл ICDC или Train the Trainers, или проверьте номер сертификата.", zh: "查询谁已完成ICDC或Train the Trainers，或验证证书编号。" },
        [], { parent: "icdc", navTitle: { en: "Find a graduate", es: "Buscar egresados", ru: "Найти выпускника", zh: "查找结业学员" } }),
      P("academy",
        { en: "ICF Academy", es: "ICF Academy", ru: "ICF Academy", zh: "ICF学院" },
        { en: "Free online workshops, webinars and roundtables. The more we learn from each other, the better we can support one another.", es: "Talleres, webinars y mesas redondas en línea y gratuitos. Cuanto más aprendemos unos de otros, mejor nos apoyamos.", ru: "Бесплатные онлайн-семинары, вебинары и круглые столы. Чем больше мы учимся друг у друга, тем лучше поддерживаем друг друга.", zh: "免费的在线工作坊、网络研讨会和圆桌讨论。我们相互学习越多，就越能彼此支持。" },
        ["/icf-programs/icf-academy/", "/icf-programs/icf-academy/icf-academy-season-7/", "/icf-programs/icf-academy/icf-academy-season-6/", "/icf-programs/icf-academy/icf-academy-season-5/", "/icf-programs/icf-academy/past-icf-academy-episodes/"]),
      P("study-tours",
        { en: "Camp Study Tours", es: "Tours de estudio de campamentos", ru: "Учебные туры по лагерям", zh: "营地学习之旅" },
        { en: "Short documentaries that bring camps from different countries to you.", es: "Documentales cortos que te acercan campamentos de distintos países.", ru: "Короткие фильмы о лагерях разных стран.", zh: "带你走近各国营地的短纪录片。" },
        ["/icf-programs/icf-camp-tours/", "/icf-programs/icf-camp-tours/spanish/", "/icf-programs/icf-camp-tours/russian/", "/icf-programs/icf-camp-tours/chinese/"]),
      P("awards",
        { en: "Awards & recognition", es: "Premios y reconocimientos", ru: "Награды и признание", zh: "奖项与表彰" },
        { en: "Celebrating excellence in camping, with all past recipients.", es: "Celebramos la excelencia en los campamentos, con todos los galardonados anteriores.", ru: "Признание выдающихся достижений в лагерном деле и все прошлые лауреаты.", zh: "表彰营地领域的卓越贡献，并列出历届获奖者。" },
        [
          "/icf-programs/awards/", "/icf-programs/awards/icf-award-recipients/", "/icf-programs/awards/awards-nomination-form/",
          "/icf-programs/awards/butterfly-award-and-past-recipients/", "/icf-programs/awards/abbott-fenn-druzhba-award-description-and-past-recipients/",
          "/icf-programs/awards/letter-of-merit-and-past-recipients/", "/icf-programs/awards/camp-research-education-award/",
          "/icf-programs/awards/emerging-camp-leaders-award/", "/icf-programs/awards/icf-milestone-program/",
          "/icf-programs/awards/2026-icf-award-recipients/", "/icf-programs/awards/2025-icf-award-recipients/", "/2024-icf-award-recipients/",
          "/2023-icf-award-recipients/", "/2022-icf-award-recipients/", "/2021-icf-award-recipients/", "/2020-icf-award-recipients/",
        ],
        { auto: true }),
      P("youth-achievement-award",
        { en: "Youth Achievement Award", es: "Youth Achievement Award", ru: "Youth Achievement Award", zh: "青年成就奖" },
        { en: "A program that recognizes young people's growth through camp.", es: "Un programa que reconoce el crecimiento de los jóvenes a través del campamento.", ru: "Программа, отмечающая развитие молодёжи через лагерь.", zh: "表彰青少年通过营地获得成长的项目。" },
        ["/icf-programs/youth-achievement-award/"]),
      P("bowker-fund",
        { en: "Bill & Jenny Bowker Scholarship Fund", es: "Fondo de becas Bill y Jenny Bowker", ru: "Стипендиальный фонд Билла и Дженни Боукер", zh: "比尔与珍妮·鲍克奖学金" },
        { en: "Helping emerging camp leaders take part in ICF events.", es: "Apoyo para que nuevos líderes de campamento participen en eventos de la ICF.", ru: "Помощь молодым лидерам лагерей в участии в событиях ICF.", zh: "资助新兴营地领导者参加ICF活动。" },
        ["/icf-programs/bill-jenny-bowker-fund/", "/icf-programs/bill-jenny-bowker-fund/criteria-for-application/", "/icf-programs/bill-jenny-bowker-fund/application-forms/"]),
      P("research",
        { en: "Research", es: "Investigación", ru: "Исследования", zh: "研究" },
        { en: "Research on camp and youth development, across borders.", es: "Investigación sobre campamentos y desarrollo juvenil, entre países.", ru: "Исследования лагерей и развития молодёжи в разных странах.", zh: "跨国界的营地与青少年发展研究。" },
        ["/icf-programs/research/"]),
    ],
  },
  {
    slug: "membership",
    inNav: true,
    title: { en: "Membership", es: "Membresía", ru: "Членство", zh: "会员" },
    summary: {
      en: "Join camp professionals, camps and associations from over 100 countries.",
      es: "Únete a profesionales, campamentos y asociaciones de más de 100 países.",
      ru: "Присоединяйтесь к специалистам, лагерям и ассоциациям из более чем 100 стран.",
      zh: "加入来自100多个国家的营地专业人士、营地和协会。",
    },
    oldUrls: ["/membership/"],
    children: [
      P("join",
        { en: "Membership types & how to join", es: "Tipos de membresía y cómo unirte", ru: "Виды членства и как вступить", zh: "会员类型与加入方式" },
        { en: "Compare memberships, benefits and fees, and apply online.", es: "Compara membresías, beneficios y cuotas, y solicita en línea.", ru: "Сравните виды членства, преимущества и взносы и подайте заявку онлайн.", zh: "比较会员类型、权益和费用，并在线申请。" },
        ["/membership/how-to-join/", "/membership/icf-online-membership-application-form/", "/membership/membership-links/"],
        { form: true }),
      P("association-network",
        { en: "Association Network", es: "Red de asociaciones", ru: "Сеть ассоциаций", zh: "协会网络" },
        { en: "National and regional camp associations that are ICF members.", es: "Asociaciones nacionales y regionales de campamentos miembros de la ICF.", ru: "Национальные и региональные ассоциации лагерей — члены ICF.", zh: "作为ICF会员的国家和地区营地协会。" },
        ["/membership/association-network/"], { auto: true }),
      P("association-reps",
        { en: "Association representatives' area", es: "Zona de representantes de asociaciones", ru: "Раздел для представителей ассоциаций", zh: "协会代表专区" },
        { en: "A private space for representatives of national and regional camp associations: shared documents, meetings and updates.", es: "Un espacio privado para representantes de asociaciones nacionales y regionales: documentos compartidos, reuniones y novedades.", ru: "Закрытое пространство для представителей национальных и региональных ассоциаций: общие документы, встречи и новости.", zh: "国家和地区营地协会代表的专属空间：共享文件、会议和最新动态。" },
        [], { access: "association-reps", form: true }),
      P("business-affiliates",
        { en: "Business Affiliates", es: "Empresas afiliadas", ru: "Бизнес-партнёры", zh: "企业会员" },
        { en: "Companies that support and partner with the camping community.", es: "Empresas que apoyan y colaboran con la comunidad de campamentos.", ru: "Компании, которые поддерживают лагерное сообщество и сотрудничают с ним.", zh: "支持营地社区并与之合作的企业。" },
        ["/membership/business-affiliates/", "/membership/business-affiliates/campfront/", "/membership/business-affiliates/ccusa/", "/membership/business-affiliates/viristar/", "/membership/business-affiliates/touch-adventures/"], { auto: true }),
      P("premium-supporters",
        { en: "Premium Supporters", es: "Patrocinadores Premium", ru: "Премиум-сторонники", zh: "高级支持者" },
        { en: "Organizations that make an extra commitment to ICF's mission.", es: "Organizaciones que hacen un compromiso adicional con la misión de la ICF.", ru: "Организации, особо поддерживающие миссию ICF.", zh: "对ICF使命做出额外承诺的组织。" },
        ["/membership/icf-premium-supporter/", "/icf_premium_supporter_application_formsaf/"], { auto: true, form: true }),
      P("anniversaries",
        { en: "Member Anniversaries", es: "Aniversarios de miembros", ru: "Юбилеи членов", zh: "会员周年纪念" },
        { en: "Camps, associations and businesses celebrating a founding anniversary this year.", es: "Campamentos, asociaciones y empresas que cumplen años de fundados este año.", ru: "Лагеря, ассоциации и компании, отмечающие в этом году годовщину основания.", zh: "今年迎来成立周年的营地、协会和企业。" },
        [], { auto: true }),
    ],
  },
  {
    slug: "member-list",
    inNav: true,
    title: { en: "Member List", es: "Lista de miembros", ru: "Список членов", zh: "会员名录" },
    summary: {
      en: "Find the camps, associations, individuals and businesses around the world that are members of ICF.",
      es: "Encuentra los campamentos, asociaciones, personas y empresas del mundo que son miembros de la ICF.",
      ru: "Лагеря, ассоциации, частные лица и компании по всему миру, которые являются членами ICF.",
      zh: "查找世界各地属于ICF会员的营地、协会、个人和企业。",
    },
    oldUrls: [],
    auto: true,
    children: [],
  },
  {
    slug: "library",
    inNav: true,
    title: { en: "Library", es: "Biblioteca", ru: "Библиотека", zh: "资料库" },
    summary: {
      en: "Documents and videos from the camping community and the ICF: some open to everyone, others for Affiliates and members.",
      es: "Documentos y videos de la comunidad de campamentos y de la ICF: unos abiertos a todo público y otros para Affiliates y miembros.",
      ru: "Документы и видео от лагерного сообщества и ICF: часть открыта для всех, часть — для Affiliates и членов.",
      zh: "来自营地社区和ICF的文档与视频：部分向所有人开放，部分仅限Affiliates和会员。",
    },
    oldUrls: ["/camp-resources/"],
    children: [
      P("open",
        { en: "Open library", es: "Biblioteca abierta", ru: "Открытая библиотека", zh: "公开资料" },
        { en: "Guides, research, ICF Academy recordings and documents, free for everyone.", es: "Guías, investigación, grabaciones de ICF Academy y documentos, gratis para todos.", ru: "Руководства, исследования, записи ICF Academy и документы — бесплатно для всех.", zh: "指南、研究、ICF学院录像和文件，所有人均可免费使用。" },
        ["/camp-resources/", "/icf-programs/research/", "/icf-programs/icf-academy/past-icf-academy-episodes/"]),
      P("members",
        { en: "Members' library", es: "Biblioteca para miembros", ru: "Библиотека для членов", zh: "会员资料库" },
        { en: "Exclusive resources for ICF members. What you can see depends on your membership type.", es: "Recursos exclusivos para miembros de la ICF. Lo que ves depende de tu tipo de membresía.", ru: "Эксклюзивные материалы для членов ICF. Доступ зависит от вида членства.", zh: "ICF会员专属资源。可查看的内容取决于你的会员类型。" },
        [], { access: "members" }),
      P("share",
        { en: "Share your knowledge", es: "Comparte tu conocimiento", ru: "Поделитесь опытом", zh: "分享你的经验" },
        { en: "Good at something? Send a document or a short video; the ICF team reviews it and publishes it in the Library.", es: "¿Eres muy bueno en algo? Manda un documento o un video corto; el equipo de la ICF lo revisa y lo publica en la Biblioteca.", ru: "У вас что-то хорошо получается? Отправьте документ или короткое видео — команда ICF проверит и опубликует его в Библиотеке.", zh: "擅长某件事？发送一份文档或一段短视频，ICF团队审核后会发布到资料库。" },
        [], { access: "members", form: true }),
      P("archive",
        { en: "Resources & archive", es: "Recursos y archivo", ru: "Материалы и архив", zh: "资源与存档" },
        { en: "Earlier resources, including the 2020–2021 COVID-19 collection.", es: "Recursos anteriores, incluida la colección sobre COVID-19 de 2020–2021.", ru: "Прежние материалы, включая подборку о COVID-19 за 2020–2021 годы.", zh: "过往资源，包括2020–2021年新冠疫情资料合集。" },
        ["/camp-resources/", "/camp-resources/covid-19-index-resources/", "/covid-19-resources-sharing/", "/campcares/", "/camp-cares-camp-matters/"]),
    ],
  },
  {
    slug: "news",
    inNav: true,
    title: { en: "News & media", es: "Noticias y medios", ru: "Новости и медиа", zh: "新闻与媒体" },
    summary: {
      en: "Stories, updates and media from the camping community around the world.",
      es: "Historias, novedades y medios de la comunidad de campamentos de todo el mundo.",
      ru: "Истории, новости и медиа лагерного сообщества со всего мира.",
      zh: "来自全球营地社区的故事、动态和媒体资料。",
    },
    oldUrls: ["/news/"],
    children: [
      P("latest",
        { en: "Latest news", es: "Últimas noticias", ru: "Последние новости", zh: "最新消息" },
        { en: "News from ICF, member associations and events — more than 240 articles since 2015.", es: "Noticias de la ICF, asociaciones miembro y eventos: más de 240 artículos desde 2015.", ru: "Новости ICF, ассоциаций-членов и мероприятий — более 240 статей с 2015 года.", zh: "来自ICF、会员协会和各类活动的新闻——自2015年以来超过240篇文章。" },
        ["/news/"]),
      P("newsletter",
        { en: "Newsletter", es: "Boletín", ru: "Рассылка", zh: "电子通讯" },
        { en: "Get ICF news in your inbox.", es: "Recibe las noticias de la ICF en tu correo.", ru: "Получайте новости ICF по электронной почте.", zh: "通过邮件接收ICF新闻。" },
        ["/news/e-newsletter-subscription/", "/icf-mailing-list/"]),
      P("your-stories",
        { en: "Share your story", es: "Comparte tu historia", ru: "Поделитесь историей", zh: "分享你的故事" },
        { en: "Send us news from your camp or association.", es: "Envíanos noticias de tu campamento o asociación.", ru: "Присылайте новости вашего лагеря или ассоциации.", zh: "向我们发送你的营地或协会的新闻。" },
        ["/news/your-stories/"]),
      P("gallery",
        { en: "Community gallery", es: "Galería de la comunidad", ru: "Галерея сообщества", zh: "社区相册" },
        { en: "Photos from member camps, ICDCs, congresses and events around the world. Filter by tag: camp, waterfront, ICDC, ICC…", es: "Fotos de campamentos miembros, ICDC, congresos y eventos de todo el mundo. Filtra por etiqueta: campamento, alberca, ICDC, ICC…", ru: "Фотографии лагерей-членов, ICDC, конгрессов и мероприятий со всего мира. Фильтр по меткам: лагерь, водоём, ICDC, ICC…", zh: "来自全球会员营地、ICDC、大会和活动的照片。可按标签筛选：营地、水上、ICDC、ICC……" },
        ["/icf-media/", "/icf-media/icf-photos/faces-of-camps/", "/icf-media/icf-photos/icf-around-the-world/", "/icf-media/icf-photos/icf-congresses/", "/icf-media/icf-photos/icdc-courses/"], { auto: true }),
      P("share-photos",
        { en: "Share your photos", es: "Sube tus fotos", ru: "Поделитесь фото", zh: "上传你的照片" },
        { en: "Upload photos of your camp or event and tag them. The ICF team reviews each photo before it is published.", es: "Sube fotos de tu campamento o evento y etiquétalas. El equipo de la ICF revisa cada foto antes de publicarla.", ru: "Загрузите фото вашего лагеря или мероприятия и добавьте метки. Команда ICF проверяет каждое фото перед публикацией.", zh: "上传你的营地或活动照片并添加标签。ICF团队会在发布前审核每张照片。" },
        [], { access: "members", form: true }),
      P("videos",
        { en: "Videos", es: "Videos", ru: "Видео", zh: "视频" },
        { en: "ICF Academy episodes, congress highlights and more.", es: "Episodios de ICF Academy, momentos de los congresos y más.", ru: "Выпуски ICF Academy, лучшие моменты конгрессов и многое другое.", zh: "ICF学院节目、大会精彩瞬间等。" },
        ["/icf-media/icf-videos/"]),
      P("press",
        { en: "Press room", es: "Sala de prensa", ru: "Пресс-центр", zh: "新闻中心" },
        { en: "Resources for journalists and partners.", es: "Recursos para periodistas y aliados.", ru: "Материалы для журналистов и партнёров.", zh: "面向记者和合作伙伴的资料。" },
        ["/press-room/"]),
    ],
  },
  {
    slug: "contact",
    inNav: false,
    title: { en: "Contact", es: "Contacto", ru: "Контакты", zh: "联系我们" },
    summary: {
      en: "Questions about ICF, membership or events? We're happy to help, in your language if needed.",
      es: "¿Preguntas sobre la ICF, la membresía o los eventos? Con gusto te ayudamos, en tu idioma si lo necesitas.",
      ru: "Вопросы об ICF, членстве или мероприятиях? Мы с радостью поможем, при необходимости — на вашем языке.",
      zh: "对ICF、会员或活动有疑问？我们乐意帮忙，如有需要可使用你的语言。",
    },
    oldUrls: ["/contact-us/"],
    children: [],
  },
  {
    slug: "privacy",
    inNav: false,
    title: { en: "Privacy statement", es: "Aviso de privacidad", ru: "Политика конфиденциальности", zh: "隐私声明" },
    summary: { en: "How ICF handles your personal information.", es: "Cómo maneja la ICF tu información personal.", ru: "Как ICF обращается с вашими персональными данными.", zh: "ICF如何处理你的个人信息。" },
    oldUrls: ["/privacy-statement/"],
    children: [],
  },
  {
    slug: "terms",
    inNav: false,
    title: { en: "Terms of use", es: "Términos de uso", ru: "Условия использования", zh: "使用条款" },
    summary: { en: "The terms for using this website.", es: "Las condiciones para usar este sitio.", ru: "Условия использования этого сайта.", zh: "本网站的使用条款。" },
    oldUrls: ["/terms-of-use/"],
    children: [],
  },
];

export const navSections = siteMap.filter((s) => s.inNav);

/** Páginas de primer nivel de una sección (las subpáginas van dentro de su página). */
export const topPages = (s: SiteSection) => s.children.filter((p) => !p.parent);
/** Subpáginas de una página (p. ej. las del ICDC). */
export const subPages = (s: SiteSection, slug: string) => s.children.filter((p) => p.parent === slug);
export const navLabel = (p: SitePage, locale: Locale) => (p.navTitle ?? p.title)[locale];

export function findSection(slug: string) {
  return siteMap.find((s) => s.slug === slug);
}

export function findPage(sectionSlug: string, pageSlug: string) {
  const section = findSection(sectionSlug);
  const page = section?.children.find((p) => p.slug === pageSlug);
  return section && page ? { section, page } : undefined;
}

export const OLD_SITE = "https://www.icfconnect.net";
