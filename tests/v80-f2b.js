import fs from "node:fs";
import assert from "node:assert/strict";
import {assess} from "../src/services/pedagogy.js";
const cases=[
  {
    "path": "content/en/A1/module-01.json",
    "id": "exam-w1-guided",
    "response": "My name is Mia. I come from France. I live in Lyon. I speak French.",
    "badUnit": 1
  },
  {
    "path": "content/en/A1/module-02.json",
    "id": "v80-ew0",
    "response": "I have got an aunt. She lives in Manchester.",
    "badUnit": 0
  },
  {
    "path": "content/en/A1/module-03.json",
    "id": "ex-writing-31",
    "response": "I wake up at 8. I read in the evening.",
    "badUnit": 0
  },
  {
    "path": "content/en/A1/module-04.json",
    "id": "ex-writing-31",
    "response": "I would like a sandwich. I pay with a card.",
    "badUnit": 1
  },
  {
    "path": "content/es/A1/module-03.json",
    "id": "ex-writing-31",
    "response": "Me levanto a las 9. Leo por la tarde.",
    "badUnit": 0
  },
  {
    "path": "content/es/A1/module-05.json",
    "id": "ex-writing-31",
    "response": "Voy a la estación. Cojo un taxi.",
    "badUnit": 1
  },
  {
    "path": "content/ja/A1/module-01.json",
    "id": "exam-w1-guided",
    "response": "わたしはケンです。日本人です。会社員です。",
    "badUnit": 0
  },
  {
    "path": "content/ja/A1/module-04.json",
    "id": "ja4-e31",
    "response": "魚が大好きです。ラーメンにします。",
    "badUnit": 1
  },
  {
    "path": "content/ja/A1/module-05.json",
    "id": "ja5-e31",
    "response": "京都に電車で行きます。駅で降ります。",
    "badUnit": 0
  },
  {
    "path": "content/pt-BR/A1/module-03.json",
    "id": "ex-writing-31",
    "response": "Acordo às 8 horas. Trabalho à tarde.",
    "badUnit": 0
  },
  {
    "path": "content/pt-BR/A1/module-04.json",
    "id": "exam-writing-31",
    "response": "Peço peixe. Pago no cartão.",
    "badUnit": 1
  }
];
for(const c of cases){const a=JSON.parse(fs.readFileSync(c.path)).exam.find(x=>x.id===c.id);assert.equal(assess(a,c.response).status,"correct",c.path);const bad=a.units.map((u,i)=>i===c.badUnit?"xyz contresens":u[0]).join("。 ");const result=assess(a,bad);assert.equal(result.status,"partial",c.path);assert.equal(result.fraction,(a.units.length-1)/a.units.length);}
console.log("F2b: 11 positive cases and 11 partial-credit controls passed");
