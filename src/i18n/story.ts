import type { AppLang } from './locale';

/** Portuguese source → English / Spanish. Keys use Mc as the player placeholder. */
const EN: Record<string, string> = {
  'Oi Mc': 'Hey Mc',
  'Oi?': 'Hey?',
  'Lowe? Sou eu. Senti que alguma coisa estava errada.':
    "Lowe? It's me. I felt like something was wrong.",
  'Lowe? Sou eu. Ainda penso em você. Senti sua falta.':
    "Lowe? It's me. I still think about you. I missed you.",
  'Mc…': 'Mc…',
  'Então você também sentiu.': 'Then you felt it too.',
  'Eu também senti sua falta.': 'I missed you too.',
  'Sou eu. O Lowe, irmão da Ruby.': "It's me. Lowe, Ruby's brother.",
  'Sou eu, o Lowe, irmão da Ruby': "It's me, Lowe, Ruby's brother",
  'Ah meu Deus, Lowe?': 'Oh my God, Lowe?',
  'Desculpa, não consegui te reconhecer pela sua foto':
    "Sorry, I couldn't recognize you from your photo",
  'Como vocês estão?': 'How are you guys?',
  Mc: 'Mc',
  'Você viu minha irmã recentemente?': 'Have you seen my sister lately?',
  'Não, Lowe, eu não a vi': "No, Lowe, I haven't seen her",
  'Eu não a vejo desde que vocês se mudaram':
    "I haven't seen her since you moved away",
  Ah: 'Ah',
  Ok: 'Ok',
  'Desculpe o incômodo': 'Sorry to bother you',
  'Lowe, espera': 'Lowe, wait',
  'Aconteceu alguma coisa?': 'Did something happen?',
  'Minha irmã sumiu': 'My sister is missing',
  'O quê?': 'What?',
  'Ela não volta pra casa há dois dias. O celular dá direto na caixa postal.':
    "She hasn't come home in two days. Her phone goes straight to voicemail.",
  'Meu Deus, Lowe... Vocês já falaram com a polícia?':
    'My God, Lowe... Have you talked to the police?',
  'Como assim? Tem certeza de que ela não está na casa de algum amigo?':
    "What do you mean? Are you sure she isn't at a friend's house?",
  'A polícia diz que precisa de 48 horas pra tratar como desaparecimento oficial, mas eu CONHEÇO a minha irmã. Ela nunca faria isso.':
    "The police say they need 48 hours to treat it as an official missing-person case, but I KNOW my sister. She would never do this.",
  'Na verdade, eu te chamei porque': 'Actually, I texted you because',
  'Eu estava mexendo nas coisas dela hoje cedo no quarto... tentando achar qualquer pista.':
    "I was going through her things in her room this morning... trying to find any lead.",
  'E achei um caderno antigo. Tinha um número anotado com uma estrela do lado. Era o seu.':
    'And I found an old notebook. There was a number written down with a star next to it. It was yours.',
  'Caderno da Ruby': "Ruby's notebook",
  "Do lado do seu número tinha uma frase: 'Se tudo der errado, a Mc vai saber o que fazer com a chave.'":
    "Next to your number there was a line: 'If everything goes wrong, Mc will know what to do with the key.'",
  '"A chave"? Do que ela está falando?': '"The key"? What is she talking about?',
  'Lowe, a gente não se fala há anos. Eu não faço ideia do que isso significa.':
    "Lowe, we haven't talked in years. I have no idea what that means.",
  'Eu também não fazia ideia': "I had no idea either",
  'Até achar um pendrive escondido na capinha do celular antigo dela':
    "Until I found a flash drive hidden in the case of her old phone",
  'Está protegido por uma criptografia que eu nunca vi na vida.':
    "It's locked with encryption I've never seen in my life.",
  'Eu sei que você entende dessas coisas de tecnologia, Mc. A Ruby sempre me falava disso quando vocês eram mais novas.':
    "I know you get this tech stuff, Mc. Ruby always told me about that when you two were younger.",
  'Preciso que você me ajude a abrir esse arquivo. É a única pista que eu tenho.':
    "I need you to help me open this file. It's the only lead I have.",
  'Por favor.': 'Please.',
  'Claro Lowe, me envie o arquivo!': 'Of course Lowe, send me the file!',
  'Me deixe ver o arquivo': 'Let me see the file',
  'Mandando o arquivo agora. Qualquer coisa estranha que aparecer… me avisa.':
    "Sending the file now. If anything weird shows up… tell me.",
  '[arquivo] ruby_pendrive.enc': '[file] ruby_pendrive.enc',
  'Consegui abrir o pendrive.': 'I managed to open the flash drive.',
  'Sério?! O que tem aí?': "Seriously?! What's on it?",
  'Uma pasta com prints… e um link pra um fórum. Algo sobre “carvão” e “fumaça”.':
    'A folder with screenshots… and a link to a forum. Something about “coal” and “smoke”.',
  'Isso não faz sentido. Ruby nunca falou de fórum nenhum.':
    "That doesn't make sense. Ruby never mentioned any forum.",
  'Mc… obrigado. Eu te mando o grupo dos amigos dela. Eles precisam te conhecer.':
    "Mc… thank you. I'll send you her friends' group. They need to meet you.",
  'Amanhã. Por hoje… tenta descansar. Eu também vou tentar.':
    "Tomorrow. For today… try to rest. I'll try too.",
};

const ES: Record<string, string> = {
  'Oi Mc': 'Hola Mc',
  'Oi?': '¿Hola?',
  'Lowe? Sou eu. Senti que alguma coisa estava errada.':
    '¿Lowe? Soy yo. Sentí que algo andaba mal.',
  'Lowe? Sou eu. Ainda penso em você. Senti sua falta.':
    '¿Lowe? Soy yo. Todavía pienso en ti. Te extrañé.',
  'Mc…': 'Mc…',
  'Então você também sentiu.': 'Entonces tú también lo sentiste.',
  'Eu também senti sua falta.': 'Yo también te extrañé.',
  'Sou eu. O Lowe, irmão da Ruby.': 'Soy yo. Lowe, el hermano de Ruby.',
  'Sou eu, o Lowe, irmão da Ruby': 'Soy yo, Lowe, el hermano de Ruby',
  'Ah meu Deus, Lowe?': 'Ay Dios mío, ¿Lowe?',
  'Desculpa, não consegui te reconhecer pela sua foto':
    'Perdona, no pude reconocerte por tu foto',
  'Como vocês estão?': '¿Cómo están?',
  Mc: 'Mc',
  'Você viu minha irmã recentemente?': '¿Has visto a mi hermana últimamente?',
  'Não, Lowe, eu não a vi': 'No, Lowe, no la he visto',
  'Eu não a vejo desde que vocês se mudaram':
    'No la veo desde que se mudaron',
  Ah: 'Ah',
  Ok: 'Ok',
  'Desculpe o incômodo': 'Perdona la molestia',
  'Lowe, espera': 'Lowe, espera',
  'Aconteceu alguma coisa?': '¿Pasó algo?',
  'Minha irmã sumiu': 'Mi hermana desapareció',
  'O quê?': '¿Qué?',
  'Ela não volta pra casa há dois dias. O celular dá direto na caixa postal.':
    'No vuelve a casa desde hace dos días. El móvil va directo al buzón de voz.',
  'Meu Deus, Lowe... Vocês já falaram com a polícia?':
    'Dios mío, Lowe... ¿Ya hablaron con la policía?',
  'Como assim? Tem certeza de que ela não está na casa de algum amigo?':
    '¿Cómo así? ¿Seguro que no está en casa de algún amigo?',
  'A polícia diz que precisa de 48 horas pra tratar como desaparecimento oficial, mas eu CONHEÇO a minha irmã. Ela nunca faria isso.':
    'La policía dice que necesita 48 horas para tratarlo como desaparición oficial, pero yo CONOZCO a mi hermana. Ella nunca haría esto.',
  'Na verdade, eu te chamei porque': 'En realidad te escribí porque',
  'Eu estava mexendo nas coisas dela hoje cedo no quarto... tentando achar qualquer pista.':
    'Estaba revolviendo sus cosas en el cuarto esta mañana... buscando cualquier pista.',
  'E achei um caderno antigo. Tinha um número anotado com uma estrela do lado. Era o seu.':
    'Y encontré un cuaderno viejo. Tenía un número anotado con una estrella al lado. Era el tuyo.',
  'Caderno da Ruby': 'Cuaderno de Ruby',
  "Do lado do seu número tinha uma frase: 'Se tudo der errado, a Mc vai saber o que fazer com a chave.'":
    "Al lado de tu número había una frase: 'Si todo sale mal, Mc sabrá qué hacer con la llave.'",
  '"A chave"? Do que ela está falando?': '¿"La llave"? ¿De qué está hablando?',
  'Lowe, a gente não se fala há anos. Eu não faço ideia do que isso significa.':
    'Lowe, no hablamos desde hace años. No tengo ni idea de lo que significa.',
  'Eu também não fazia ideia': 'Yo tampoco tenía idea',
  'Até achar um pendrive escondido na capinha do celular antigo dela':
    'Hasta encontrar un pendrive escondido en la funda de su móvil viejo',
  'Está protegido por uma criptografia que eu nunca vi na vida.':
    'Está protegido con un cifrado que nunca había visto en mi vida.',
  'Eu sei que você entende dessas coisas de tecnologia, Mc. A Ruby sempre me falava disso quando vocês eram mais novas.':
    'Sé que entiendes estas cosas de tecnología, Mc. Ruby siempre me hablaba de eso cuando eran más jóvenes.',
  'Preciso que você me ajude a abrir esse arquivo. É a única pista que eu tenho.':
    'Necesito que me ayudes a abrir este archivo. Es la única pista que tengo.',
  'Por favor.': 'Por favor.',
  'Claro Lowe, me envie o arquivo!': 'Claro Lowe, ¡envíame el archivo!',
  'Me deixe ver o arquivo': 'Déjame ver el archivo',
  'Mandando o arquivo agora. Qualquer coisa estranha que aparecer… me avisa.':
    'Te mando el archivo ahora. Si aparece algo raro… avísame.',
  '[arquivo] ruby_pendrive.enc': '[archivo] ruby_pendrive.enc',
  'Consegui abrir o pendrive.': 'Conseguí abrir el pendrive.',
  'Sério?! O que tem aí?': '¿En serio? ¿Qué hay ahí?',
  'Uma pasta com prints… e um link pra um fórum. Algo sobre “carvão” e “fumaça”.':
    'Una carpeta con capturas… y un enlace a un foro. Algo sobre “carbón” y “humo”.',
  'Isso não faz sentido. Ruby nunca falou de fórum nenhum.':
    'Eso no tiene sentido. Ruby nunca habló de ningún foro.',
  'Mc… obrigado. Eu te mando o grupo dos amigos dela. Eles precisam te conhecer.':
    'Mc… gracias. Te mando el grupo de sus amigos. Necesitan conocerte.',
  'Amanhã. Por hoje… tenta descansar. Eu também vou tentar.':
    'Mañana. Por hoy… intenta descansar. Yo también lo intentaré.',
};

const TABLES: Record<AppLang, Record<string, string> | null> = {
  pt: null,
  en: EN,
  es: ES,
};

export function storyTable(lang: AppLang): Record<string, string> | null {
  return TABLES[lang];
}
