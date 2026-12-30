// Edit each title and body when you are ready.
// Text in this file is included in the public frontend build.
export const wishLetterYear = 2027

export const letterUnlock = (year: number, month: number) =>
  new Date(`${year}-${String(month).padStart(2, '0')}-01T00:00:00+03:00`)

const letterTexts = [
  { title: 'A little beginning', body: 'Write your January letter here.' },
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
