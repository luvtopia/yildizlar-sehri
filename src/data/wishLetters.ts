// Edit each title and body when you are ready.
// Text in this file is included in the public frontend build.
export const wishLetterYear = 2027

export const letterUnlock = (year: number, month: number) =>
  new Date(`${year}-${String(month).padStart(2, '0')}-01T00:00:00+03:00`)

const letterTexts = [
  {
    title: 'Happy New Year!',
    body: [
      'Hi, Naile!',
      '',
      'I hope you like this little website I made for you. We haven\'t known each other for long, yet in this short time it feels like you\'ve become one of my close friends. Even though we only recently met, you trust me—and I truly appreciate that. Honestly, lately I\'ve found myself picking up my phone looking for messages from you. Loll. Thanks for that.',
      '',
      'May the upcoming 2027 bring you joy. I believe you\'ll reach new heights this year. Most importantly, I wish you good health—and the same for your loved ones and friends. I hope you get the score you want on your exams and get into the university you\'re aiming for!',
      '',
      'I\'m endlessly grateful to you for helping make the last two weeks of my past year so bright!',
      '',
      'Warmly,',
      '',
      'Alinur',
    ].join('\n'),
  },
  { title: 'A warm light', body: 'Write your February letter here.' },
  { title: 'The quiet sky', body: 'Write your March letter here.' },
  { title: 'A spring wish', body: 'Write your April letter here.' },
  { title: 'A shared path', body: 'Write your May letter here.' },
  { title: 'Golden hours', body: 'Write your June letter here.' },
  { title: 'Summer stars', body: 'Write your July letter here.' },
  { title: 'A gentle breeze', body: 'Write your August letter here.' },
  { title: 'A new chapter', body: 'Write your September letter here.' },
  { title: 'A cozy evening', body: 'Write your October letter here.' },
  { title: 'A small lantern', body: 'Write your November letter here.' },
  { title: 'A year of wishes', body: 'Write your December letter here.' },
]

export const wishLetters = letterTexts.map((letter, index) => ({
  ...letter,
  month: index + 1,
  calendarMonth: index + 1,
  year: wishLetterYear,
}))
