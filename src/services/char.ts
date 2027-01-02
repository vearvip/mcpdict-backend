import { extractHanzi, splitUnicodeStringIgnoreSequence } from "@vearvip/hanzi-utils";
import traditionalToSimplified from "tongwen-dict/dist/t2s-char.json";
import { personalSearch,perSnapshot } from "./personalSearch";
import { characterPage, exactReadings, pronunciationBatch } from "./personalCharacters";
import { dbClient } from "../database";
import { DuYin, HanZi, YiTiZi, YuYan, ZhuShi, ZiZu } from "../utils/constant";
import { escapeFTSQuery } from "../utils"; 

const quoteToken=(s:string)=>'"'+s.replaceAll('"','""')+'"';
export function charactersInRange(variants:string[],range?:string){
  if(!range)return variants
  const allowed=new Set(dbClient.query<{char:string},[string,string]>("SELECT 漢字 AS char FROM mcpdict WHERE 分類 MATCH ? AND 漢字 IN (SELECT value FROM json_each(?))").all(quoteToken(range),JSON.stringify(variants)).map(r=>r.char))
  return variants.filter(c=>c.startsWith('□')||allowed.has(c))
}
export type QueryType = "hanzi" | "duyin" | "zhushi" | "cidian";


// Index every traditional spelling, including characters sharing a simplified form.
const annotationForms = new Map<string, Set<string>>();
for (const [traditional, simplified] of Object.entries(traditionalToSimplified)) {
  const forms = annotationForms.get(simplified) ?? new Set([simplified]);
  forms.add(traditional);
  annotationForms.set(simplified, forms);
}

function annotationGroups(query: string): string[][] {
  const tokens = splitUnicodeStringIgnoreSequence(query).filter(token => token.trim());
  const mapping: Record<string, string> = traditionalToSimplified;
  return tokens.map(token => Array.from(annotationForms.get(mapping[token] ?? token) ?? [token]));
}

function annotationMatch(groupsOfForms: string[][]): string {
  const groups = groupsOfForms.map((forms, index) => {
    const suffix = index === groupsOfForms.length - 1 ? "*" : "";
    const terms = Array.from(forms, form => `"${form.replace(/"/g, '""')}"${suffix}`);
    return `(${terms.join(" OR ")})`;
  });
  return `${ZhuShi} : (${groups.join(" AND ") || '""'})`;
}

// 查询多个字符的信息
export function queryChars(
  charList: string[],
  dialectList?: string[],
): any[] {
  if (personalSearch) return exactReadings(dbClient,charList,dialectList);
  const charStr = `${ZiZu} : (${charList.map(quoteToken).join(" OR ")})`;
  const broad = !!dialectList && dialectList.length>100;
  const dialectStr = (!broad && dialectList && Array.isArray(dialectList) && dialectList.length > 0)
    ? `AND ${YuYan} : (${dialectList.map(quoteToken).join(" OR ")})`
    : "";

  const match = charStr + " " + dialectStr;
  const rows = dbClient.query("SELECT * FROM langs WHERE langs MATCH ?").all(match) as Record<string,string>[];
  if(!broad)return rows;
  const wanted=new Set(dialectList);
  return rows.filter(row=>wanted.has(row[YuYan]))
}

// 查询多个字符的信息
export function queryCharsByType(
  queryStr: string,
  queryType: QueryType,
  dialectList?: string[],
  after?: number, range?:string, alternatives?:Record<string,string[]>, mapLabel?:string,
  cachePoints?: string[], mapReadings = false,
) {
  queryStr = escapeFTSQuery(queryStr) 
  const cached = personalSearch && Array.isArray(cachePoints) && cachePoints.length > 0;
  const forms = queryType === "zhushi" ? annotationGroups(queryStr) : [];
  let searchStr  = "";
  const broad = !!dialectList && dialectList.length>100;
  const dialectStr = (!broad && dialectList && Array.isArray(dialectList) && dialectList.length > 0)
    ? `AND ${YuYan} : (${dialectList.map(quoteToken).join(" OR ")})`
    : "";

  if (queryType == "duyin") {
    const inputs=[DuYin+' : '+quoteToken(queryStr)+'*']
    for(const [point,list] of Object.entries(alternatives||{})){
      for(const value of list)inputs.push('('+YuYan+' : '+quoteToken(point)+' AND '+DuYin+' : '+quoteToken(value)+'*)')
    }
    searchStr='('+inputs.join(' OR ')+')'
    // console.log("sqlStr:", sqlStr);
  } else if (queryType == "zhushi") {
    searchStr = annotationMatch(forms);
  } else if (queryType == "cidian") { 
    // --
  }


  const match = searchStr + " " + dialectStr;
  let restrict=broad?" AND "+YuYan+" IN (SELECT value FROM json_each(?))":"";
  const args=broad?[match,JSON.stringify(dialectList)]:[match]
  // Drop replaced points *before* pagination, including their labels and hits.
  // Browser tables replace only the language points selected by the caller.
  if (cached) {
    if (!cachePoints.every(name => typeof name === "string")) throw Error("无效的缓存语言点");
    restrict += " AND " + YuYan + " NOT IN (SELECT value FROM json_each(?))";
    args.push(JSON.stringify(cachePoints));
  }
  const pageSize = 100;
  const labelsSQL = `SELECT rowid AS id, ${ZiZu} AS labels, ${YuYan} AS language FROM langs WHERE langs MATCH ?${restrict} ORDER BY rowid`;
  const readRange = () => queryType === "duyin" && range
    ? new Set(dbClient.query<{漢字:string},[string]>("SELECT 漢字 FROM mcpdict WHERE 分類 MATCH ?")
      .all(quoteToken(range)).map(x=>x.漢字)) : null;
  let valid: Set<string> | null | undefined
  const filterRange = () => valid === undefined ? valid = readRange() : valid
  const replaced = cached ? new Set(cachePoints) : null
  const localOnly = !!dialectList?.length && replaced && dialectList.every(point => replaced.has(point))
  if (after === undefined) {
    const data = localOnly ? [] : dbClient.query("SELECT * FROM langs WHERE langs MATCH ?"+restrict+" LIMIT 50").all(...args) as Record<string, string>[];
    const variants = new Set(data.flatMap(row => row[ZiZu].split(" ").filter(Boolean)));
    return { data, variants: [...variants], nextCursor: null, ...(cached && { cache: { query: queryStr, forms } }) };
  }
  if (!Number.isSafeInteger(after) || after < 0) throw new Error("无效的分页游标");

  if (personalSearch && mapReadings && queryType === "duyin" && mapLabel === undefined) {
    const allowed = filterRange()
    const batch = localOnly
      ? { data: [], hits: [], variants: [], nextCursor: null, mapBatch: true }
      : pronunciationBatch(dbClient, match, restrict, args.slice(1), after, allowed)
    if (!cached || after > 0) return batch
    return {...batch, cache:{ query:queryStr, forms, allowed:allowed ? [...allowed] : null }}
  }
  if (personalSearch) {
    const page = localOnly
      ? { data: [], hits: [], variants: [], serverLabels: [], nextCursor: null }
      : characterPage(dbClient, labelsSQL, args, range, filterRange, after, mapLabel, cached)
    if (!cached) return page
    const allowed = filterRange()
    // Use the same annotation expansions and category as the FTS query.
    return { ...page, cache: { query: queryStr, forms, allowed: allowed ? [...allowed] : null } }
  }
  const allowed = filterRange()
  // Page by distinct display labels in first-match order. A 字組 may contain
  // several labels, and a later dialect row may still belong to this page.
  const hits = new Set<string>();
  const seen = new Set<string>();
  const page = new Set<string>();
  const rowIds: number[] = [];
  const matches = dbClient.query<{ id: number; labels: string; language: string }, string[]>(labelsSQL);
  for (const row of matches.iterate(...args)) {
    let belongs = false;
    for (const label of row.labels.split(" ")) {
      if (!label || (allowed && !label.startsWith("□") && !allowed.has(label))) continue;
      hits.add(row.language);
      if (!seen.has(label)) {
        seen.add(label);
        if (seen.size > after && page.size < pageSize) page.add(label);
      }
      if (mapLabel!==undefined ? label===(mapLabel||page.values().next().value) : page.has(label)) belongs = true;
    }
    if (belongs) rowIds.push(row.id);
  }
  const data = dbClient.query(
    "SELECT rowid AS cursor, * FROM langs WHERE rowid IN (SELECT value FROM json_each(?)) ORDER BY rowid"
  ).all(JSON.stringify(rowIds));
  return { data, hits: [...hits], variants: mapLabel!==undefined?[...seen]:[...page], nextCursor: mapLabel===undefined&&seen.size > after + pageSize ? after + pageSize : null };
}

// 查询多个字符的信息
export function queryCharInfo(char: string, infoKeyList: string[]): any[] {
  const rows=dbClient.query('SELECT * FROM mcpdict WHERE 漢字 MATCH ?').all(quoteToken(char))
  return rows.map(row=>Object.fromEntries(Object.entries(row).filter(([key])=>key===HanZi||!infoKeyList.length||infoKeyList.includes(key))))
}

// 查询多个字符的变体 - 失效
export function queryVariantsOld(charList: string[]): string[] {
  const hanziCharList = personalSearch ? charList.filter(c=>/^[\p{L}\p{N}\p{Co}□]$/u.test(c)) : extractHanzi(charList.join("")); // 提取字符串中的汉字
  const placeholders = hanziCharList.join(" OR ");
  const sqlStr = `SELECT ${HanZi}, ${YiTiZi} FROM mcpdict WHERE ${HanZi} MATCH '${placeholders}'`;
  const rows = dbClient.query(sqlStr).all();

  // 初始化变体数组
  const variants: string[] = [];

  // 遍历查询结果，将每个字符及其变体添加到变体数组中
  rows.forEach((row: any) => {
    variants.push(row[HanZi]); // 添加当前字符
    if (typeof row[YiTiZi] === "string") {
      variants.push(...row[YiTiZi].split(" ")); // 添加变体
    }
  });

  return variants.filter(ele => !!ele);
}

// 查询多个字符的变体
// Follow both directions, without recursively merging unrelated homographs.
const variantMap=perSnapshot(db=>{
  const index=new Map<string,Set<string>>()
  function add(a:string,b:string){
    if(!index.has(a))index.set(a,new Set())
    index.get(a)!.add(b)
  }
  for(const {漢字,異體字} of db.query<{漢字:string,異體字:string},[]>("SELECT 漢字,異體字 FROM mcpdict WHERE 異體字<>''").iterate()){
    for(const c of 異體字.split(/\s+/u))if(c&&c!==漢字){add(c,漢字);add(漢字,c)}
  }
  return index
})
export function variantGroups(chars:string[]){
  const index=variantMap(dbClient)
  return chars.map(char=>({char,variants:[char,...(index.get(char)||[])]}))
}
export function queryVariants(charList: string[]): string[] {
  const hanziCharList = personalSearch ? charList.filter(c=>/^[\p{L}\p{N}\p{Co}□]$/u.test(c)) : extractHanzi(charList.join("")); // 提取字符串中的汉字
  
  // 初始化变体数组
  const variants: string[] = [];
  
  if (personalSearch) {
    return variantGroups(hanziCharList).flatMap(g=>g.variants)
  }

  // 对每个字符，查询哪些字的异体字字段包含它
  hanziCharList.forEach(char => {
    variants.push(char); // 添加当前字符本身
    const sqlStr = `SELECT ${HanZi} FROM mcpdict WHERE ${YiTiZi} MATCH '${char}'`;
    const rows = dbClient.query(sqlStr).all();
    
    rows.forEach((row: any) => {
      variants.push(row[HanZi]); // 添加找到的字（这些字的异体字包含原字符）
    });
  });

  return variants.filter(ele => !!ele);
}