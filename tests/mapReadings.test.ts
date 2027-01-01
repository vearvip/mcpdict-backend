import { expect, test } from 'bun:test'
import { Database } from 'bun:sqlite'
import { pronunciationBatch, tableReadings, exactReadings } from '../src/services/personalCharacters'

function fixture() {
  const db = new Database(':memory:')
  db.exec('CREATE VIRTUAL TABLE langs USING fts5(字組, 語言, 讀音, 註釋, columnsize=0)')
  db.exec(`INSERT INTO langs(rowid, 字組, 語言, 讀音, 註釋) VALUES
  (314,'樂','甲','ŋɔk8','音樂'),(300,'𰻞','甲','piaŋ2',''),
  (90,'樂 乐','甲','lɔk8/lo6','快樂\t原註'),(80,'甲','甲-乙','ka3','其他點'),(81,'好','◇','hau3','')`)
  return db
}
test('Private reading tables use exact names, physical order, polyphony and symbol-only table names',()=>{
  const db=fixture()
  try {
    const rows=tableReadings(db,['甲'])
    expect(rows).toEqual([
      {characters:'樂 乐',language:'甲',reading:'lɔk8/lo6',note:'快樂\t原註'},
      {characters:'𰻞',language:'甲',reading:'piaŋ2',note:''},
      {characters:'樂',language:'甲',reading:'ŋɔk8',note:'音樂'},
    ])
    expect(tableReadings(db,['乙'])).toEqual([])
    expect(tableReadings(db,['◇'])).toEqual([{characters:'好',language:'◇',reading:'hau3',note:''}])
    expect(tableReadings(db,['◇','甲'],'好樂')).toHaveLength(3)
    expect(tableReadings(db,undefined,'樂')).toHaveLength(2)
    expect(()=>tableReadings(db,[])).toThrow()
  }finally{db.close()}
})
test('Pronunciation keyset batches are complete even when a full batch is outside the selected character range',()=>{
  const db=fixture()
  try {
    const insert=db.prepare('insert into langs(字組,語言,讀音,註釋)values(?,?,?,?)')
    db.transaction(()=>{
      for(let i=0;i<2048;i++) insert.run('甲 乙','乙','tsu1','note '+i)
      insert.run('中 忠','乙','tsu1/tsu2','原注')
      insert.run('□','丙','tsu1','')
      insert.run('中','丁','tsu1','')
    })()
    const read=(after:number,range:Set<string>|null)=>pronunciationBatch(db,'讀音 : "tsu"*',' AND 語言 IN (SELECT value FROM json_each(?))',['["乙","丙"]'],after,range)
    const all=read(0,null)
    expect(all.data).toHaveLength(2048)
    expect(all.variants).toEqual(['甲','乙'])
    const r=new Set(['忠'])
    const first=read(0,r)
    expect(first.data.length).toBe(0)
    expect(first.nextCursor).toBe(all.nextCursor)
    const second=read(first.nextCursor!,r)
    expect(second.variants).toEqual(['忠','□'])
    expect(second.data).toHaveLength(2)
    expect(second.data[0].註釋).toBe('原注')
    expect(second.nextCursor).toBeNull()
  }finally{db.close()}
})
test('long character searches keep exact names and physical rows, without duplicating shared labels',()=>{
 const db=fixture()
 db.exec("INSERT INTO langs VALUES ('a','甲','b',''), ('A','甲','b',''), ('A','甲','b','')")
 const middle=Array.from({length:701},(_,i)=>String.fromCodePoint(0x5300+i))
 const points=Array.from({length:3306},(_,i)=>'點'+i)
 expect(exactReadings(db,['樂',...middle,'𰻞','乐','樂'],['甲',...points]).map(x=>x.cursor)).toEqual([90,300,314])
 expect(exactReadings(db,['A','A'],['甲']).map(x=>x.字組)).toEqual(['A','A'])
 expect(exactReadings(db,['甲'],['甲'])).toEqual([])
 expect(exactReadings(db,['好'],['◇'])).toHaveLength(1)
 expect(exactReadings(db,['\u0000',' '])).toHaveLength(0)
 db.close()
})
