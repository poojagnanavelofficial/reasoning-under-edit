import {answersFor,evaluate,makeSuite,numeric,parseAnswers,promptFor} from "./benchmark.js";

const $ = id => document.getElementById(id);
const validSeed = value => /^\d{1,6}$/.test(value ?? "") && Number(value)>0;
const urlSeed = new URL(location.href).searchParams.get("seed");
let seed = validSeed(urlSeed) ? Number(urlSeed) : 2718;
let suite = makeSuite(seed);
let kind = "baseline";
let model;
let selected = 0;
let revealed = false;
let scores = [];

function el(tag,text,classes) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent=text;
    if (classes) element.className=classes;
    return element;
}

function status(correct,value) {
    return correct ? ["✓","Correct","pass"] : numeric(value) ? ["×","Incorrect","miss"] : ["–","Missing","skip"];
}

function renderPair() {
    const {pair,values,original,edited}=scores[selected];
    $("pairId").textContent=pair.id+" · "+(pair.change==="Changes"?"ANSWER-CHANGING EDIT":"ANSWER-PRESERVING EDIT");
    $("pairName").textContent=pair.name;
    $("pairNote").textContent=pair.note;
    $("reveal").setAttribute("aria-pressed",String(revealed));
    $("reveal").textContent=revealed?"Hide answer key":"Reveal answer key";
    $("versions").replaceChildren(...[pair.original,pair.edited].map((problem,i)=>{
        const card=el("article");
        const top=el("div",undefined,"version-head");
        const [symbol,label,style]=status([original,edited][i],values[i]);
        top.append(el("span",i===0?"A · Original":"B · Edited","caption"),el("span",symbol+" "+label,"result "+style));
        card.append(top,el("p",problem.text,"problem"),el("p","Run answer: "+(values[i]??"—"),"submitted"));
        if (revealed) {
            const key=el("div",undefined,"key");
            key.append(el("strong","Answer: "+problem.answer),el("p",problem.work));
            card.append(key);
        }
        return card;
    }));
}

function render() {
    const answers=kind==="model" ? model.answers : answersFor(suite,"shortcut");
    scores=evaluate(suite,answers);
    const correct=scores.reduce((sum,s)=>sum+Number(s.original)+Number(s.edited),0);
    const both=scores.filter(s=>s.original&&s.edited).length;
    const fragile=scores.filter(s=>s.original&&!s.edited).length;
    const attempted=scores.reduce((sum,s)=>sum+s.attempted,0);
    $("runKind").textContent=kind==="model"?"PASTED MODEL ANSWERS":"BUILT-IN SHORTCUT BASELINE";
    $("boardTitle").textContent=kind==="model"?model.name:"Benchmark run";
    $("questions").textContent=`${correct}/${scores.length*2}`;
    $("pairs").textContent=`${both}/${scores.length}`;
    $("fragile").textContent=fragile;
    const changing=scores.filter(s=>s.pair.change==="Changes"&&s.original&&s.edited).length;
    $("editBreakdown").textContent=`Answer-changing pairs ${changing}/4 · Answer-preserving pairs ${both-changing}/4`;
    $("runStatus").textContent=`Seed ${seed} · ${attempted}/${scores.length*2} answered. Select a pair to inspect both versions.`;
    $("baseline").hidden=!model;
    $("baseline").textContent=kind==="model"?"Show baseline":"Show model run";
    $("matrix").replaceChildren(...scores.map(({pair,values,original,edited},i)=>{
        const row=el("tr");
        const lead=el("th");
        lead.scope="row";
        const button=el("button",undefined,"pair-button");
        button.type="button";
        button.setAttribute("aria-pressed",String(selected===i));
        button.append(el("span",pair.id,"row-id"),el("span",pair.name));
        button.addEventListener("click",()=>{
            selected=i;
            $("matrix").querySelectorAll("button").forEach((control,j)=>control.setAttribute("aria-pressed",String(i===j)));
            renderPair();
            $("detail").focus();
        });
        lead.append(button);
        row.append(lead,el("td",pair.change,pair.change==="Changes"?"changes":"same-answer"));
        [original,edited].forEach((correct,j)=>{
            const cell=el("td");
            const [symbol,label,style]=status(correct,values[j]);
            const tile=el("span",symbol,"tile "+style);
            tile.setAttribute("aria-hidden","true");
            cell.append(tile,el("span",label,"sr"));
            row.append(cell);
        });
        return row;
    }));
    renderPair();
}

function load(next) {
    seed=next;
    $("seed").value=seed;
    const url=new URL(location.href);
    url.searchParams.set("seed",seed);
    history.replaceState({}, "",url);
    suite=makeSuite(seed);
    model=undefined;
    kind="baseline";
    selected=0;
    revealed=false;
    $("modelForm").reset();
    render();
}

$("seed").value=seed;
$("seedForm").addEventListener("submit",event=>{
    event.preventDefault();
    const value=$("seed").value;
    if (validSeed(value) && Number(value)!==seed) load(Number(value));
});
$("newSeed").addEventListener("click",()=>{
    const random=crypto.getRandomValues(new Uint32Array(1))[0];
    const next=1+random%999999;
    load(next===seed ? 1+next%999999 : next);
});
$("reveal").addEventListener("click",()=>{revealed=!revealed;renderPair();});
$("prompt").addEventListener("click",()=>{
    $("promptText").value=promptFor(suite);
    $("copyStatus").textContent="";
    $("promptDialog").showModal();
});
$("copy").addEventListener("click",async()=>{
    try {
        await navigator.clipboard.writeText($("promptText").value);
        $("copyStatus").textContent="Prompt copied.";
    } catch {
        $("promptText").select();
        $("copyStatus").textContent="Prompt selected. Copy it with your keyboard.";
    }
});
$("showModel").addEventListener("click",()=>{
    $("modelSeed").textContent=`Paste the response to the prompt for seed ${seed}.`;
    $("formError").textContent="";
    $("modelDialog").showModal();
});
$("modelForm").addEventListener("submit",event=>{
    event.preventDefault();
    try {
        const answers=parseAnswers($("modelAnswers").value,suite);
        model={name:$("modelName").value.trim()||"Model run",answers};
        kind="model";
        $("modelDialog").close();
        render();
    } catch (error) {
        $("formError").textContent=error.message;
    }
});
$("baseline").addEventListener("click",()=>{kind=kind==="model"?"baseline":"model";render();});
document.querySelectorAll("[data-close]").forEach(button=>
    button.addEventListener("click",()=>$(button.dataset.close).close()));

$("export").addEventListener("click",()=>{
    const data={
        benchmark:"Reasoning Under Edit", suiteVersion:1, seed, kind,
        runName:kind==="model"?model.name:"Shortcut baseline",
        metrics:{
            correct:scores.reduce((sum,s)=>sum+Number(s.original)+Number(s.edited),0),
            total:scores.length*2, attempted:scores.reduce((sum,s)=>sum+s.attempted,0),
            pairsCorrect:scores.filter(s=>s.original&&s.edited).length, pairsTotal:scores.length,
            originalOnly:scores.filter(s=>s.original&&!s.edited).length
        },
        pairs:scores.map(({pair,values,original,edited})=>({
            id:pair.id, name:pair.name, answerChanges:pair.change==="Changes",
            original:{promptId:pair.original.promptId,question:pair.original.text,expected:pair.original.answer,submitted:values[0]??null,correct:original},
            edited:{promptId:pair.edited.promptId,question:pair.edited.text,expected:pair.edited.answer,submitted:values[1]??null,correct:edited}
        }))
    };
    const dest=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"}));
    const link=el("a");
    link.href=dest;
    link.download=`reasoning-under-edit-${seed}.json`;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(dest),1000);
});
render();
