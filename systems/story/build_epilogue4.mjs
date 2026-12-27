// V.01-68 신공강림 에필로그(4-6) — story-chapters/ch4.json 의 4-6 을 story-epilogue.js 로 내보낸다.
//   4장이 서버에 이미 공개되어 있어도(에필로그가 없는 옛 파일) quest.js 가 이 장면을 4장 끝에 붙인다.
//   실행: node systems/story/build_epilogue4.mjs
import { readFileSync, writeFileSync } from 'node:fs'
const root = new URL('../../', import.meta.url)
const scene = JSON.parse(readFileSync(new URL('story-chapters/ch4.json', root), 'utf8')).scenes.find((s) => s.id === '4-6')
if (!scene) throw new Error('4-6 이 없다')
writeFileSync(new URL('story-epilogue.js', root), `/* 비령 — 신공강림 에필로그(4장 끝). systems/story/build_epilogue4.mjs 가 만든다. 직접 고치지 말 것. */\nwindow.BIRYEONG_EPILOGUES = { 4: [${JSON.stringify(scene)}] };\n`)
console.log('4-6', scene.lines.length, '줄')
