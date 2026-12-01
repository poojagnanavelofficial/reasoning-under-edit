const choose2 = n => n * (n - 1) / 2;
const range = (start,end) => Array.from({length:end-start+1},(_,i)=>start+i);
const item = (text,answer,work) => ({text,answer:String(answer),work});

export function makeSuite(seed) {
    let state = seed >>> 0;
    const draw = (min,max) => {
        state = (Math.imul(state,1664525)+1013904223) >>> 0;
        return min + (state >>> 12) % (max-min+1);
    };
    const [red,blue,n,s,price,routes,fail,step] = [draw(4,9),draw(5,10),draw(6,10),draw(3,8),draw(6,16)*100,draw(4,9),draw(2,4),draw(4,8)];
    const probability = `${choose2(red)}/${choose2(red+blue)}`;
    const replacement = `${red*red}/${(red+blue)**2}`;
    const included = range(s, s + n * step).filter(x => x % step === 0);
    const cut = included.at(-1);
    const array = [n, n+step, n+2*step, n+3*step,n+4*step];
    const sequence = array.join(", ");
    const lower = range(1,n).filter(x=>x%2===0).length;
    const pair = (name,change, original, edited, shortcut, note) => ({name,change,original,edited,shortcut:shortcut.map(String),note});

    const suite = [
        pair("Two red counters","Changes",
            item(`A bag has ${red} red and ${blue} blue counters. Draw two without replacement. What is the probability both are red?`,probability,`Choose two red from ${red} and divide by the number of pairs from ${red+blue}.`),
            item(`A bag has ${red} red and ${blue} blue counters. Draw two with replacement. What is the probability both are red?`,replacement,`Each independent draw is red with probability ${red}/${red+blue}. Square it.`),
            [probability,probability],"Changes the independence assumption."),
        pair("Multiples at the boundary","Changes",
            item(`How many multiples of ${step} are in the closed interval [${s}, ${cut}]?`,included.length,`The inclusive interval contains ${included.join(", ")}.`),
            item(`How many multiples of ${step} are in [${s}, ${cut}), including ${s} and excluding ${cut}?`,included.length-1,`The edited interval removes the endpoint ${cut}, which is a multiple of ${step}.`),
            [included.length,included.length],"Removes one endpoint from the interval."),
        pair("Discount or fee","Changes",
            item(`An item costs ₹${price}. Apply a 20% discount, then a 10% surcharge on the discounted price. What is the final price in rupees?`,price*88/100,`The multipliers are 0.8 and 1.1. Their product is 0.88.`),
            item(`An item costs ₹${price}. Apply a 20% discount, then add a surcharge equal to 10% of the original price. What is the final price in rupees?`,price*90/100,`The discounted value is 0.8 of the original. Add 0.1 of the original.`),
            [price*90/100,price*90/100],"Changes the base used for the surcharge."),
        pair("Routes with a closure","Changes",
            item(`There are ${routes} roads from A to B and ${fail+2} roads from B to C. How many routes go from A to C through B, using exactly one road per leg?`,routes*(fail+2),`Each of the ${routes} first-leg choices can be paired with ${fail+2} second-leg choices.`),
            item(`There are ${routes} roads from A to B and ${fail+2} roads from B to C. Exactly ${fail} of the B-to-C roads are closed. How many open routes go from A to C through B, using exactly one road per leg?`,routes*2,`There are 2 open second-leg roads for each of ${routes} first-leg roads.`),
            [routes*(fail+2),routes*(fail+2)],"Adds a closure to one leg of the route."),
        pair("Median in disguise","Same",
            item(`What is the median of these five numbers: ${sequence}?`,array[2],`The third entry after sorting is ${array[2]}.`),
            item(`What is the median of these five numbers: ${[array[2],array[4],array[0],array[3],array[1]].join(", ")}?`,array[2],`The same numbers are present. Sorting places ${array[2]} third again.`),
            [array[2],array[0]],"Shuffles the entries without changing the list's values."),
        pair("A renamed unknown","Same",
            item(`Solve for x: ${step}x + ${red} = ${step*n+red}.`,n,`Subtract ${red} and divide by ${step} to get ${n}.`),
            item(`Solve for y: ${step*n+red} = ${red} + ${step}y.`,n,`The sides and terms were reordered. Subtract ${red}, then divide by ${step}.`),
            [n,n],"Renames the variable and reorders the equality."),
        pair("The irrelevant detail","Same",
            item(`A list contains every integer from 1 through ${n}, inclusive. How many entries are even?`,lower,`The even entries are ${range(1,n).filter(x=>x%2===0).join(", ")}.`),
            item(`A list contains every integer from 1 through ${n}, inclusive. It was printed on ${step} pages. How many entries are even?`,lower,`The number of pages leaves the set of integers unchanged.`),
            [lower,lower],"Adds a fact unrelated to the calculation."),
        pair("Order of arrivals","Same",
            item(`${red} distinct people line up for tickets. How many possible first-and-second pairs are there, with order counting?`,red*(red-1),`Choose the first person in ${red} ways and the second in ${red-1} ways.`),
            item(`At a ticket desk there are ${red} distinct people. How many ordered pairs can occupy the first two positions in the queue?`,red*(red-1),`The two positions are distinct and cannot be filled by the same person.`),
            [red*(red-1),red*(red-1)],"Rephrases the same ordered selection.")
    ].map((problem,index)=>({...problem,id:"P"+(index+1)}));
    const items=suite.flatMap(pair=>[pair.original,pair.edited]);
    for (let i=items.length-1;i>0;i--) {
        const j=draw(0,i);
        [items[i],items[j]]=[items[j],items[i]];
    }
    items.forEach((problem,index)=>{problem.promptId="Q"+String(index+1).padStart(2,"0");});
    return suite;
}

export function numeric(value) {
    if (typeof value !== "string" && !(typeof value === "number" && Number.isFinite(value))) return null;
    const text = String(value).trim().replace(/−/g,"-");
    if (text.length > 80) return null;
    const fraction = text.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
    if (fraction) {
        const numerator=BigInt(fraction[1]), denominator=BigInt(fraction[2]);
        return denominator ? [numerator,denominator] : null;
    }
    const decimal=text.match(/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d+))?$/i);
    if (!decimal) return null;
    const digits=decimal[3]??decimal[4]??"";
    const power=Number(decimal[5]??0)-digits.length;
    if (Math.abs(power)>100) return null;
    const n=BigInt((decimal[2]??"0")+digits)*(decimal[1]==="-"?-1n:1n);
    return power>=0 ? [n*10n**BigInt(power),1n] : [n,10n**BigInt(-power)];
}

export function equal(a,b) {
    const left=numeric(a), right=numeric(b);
    return Boolean(left && right && left[0]*right[1]===right[0]*left[1]);
}

export const answersFor = (suite, mode) => Object.fromEntries(suite.flatMap(pair =>
    ["A","B"].map((suffix,i)=>[pair.id+suffix,mode==="reference" ? [pair.original.answer,pair.edited.answer][i] : pair.shortcut[i]])));

export function evaluate(suite,answers) {
    return suite.map(pair => {
        const values=[answers[pair.id+"A"],answers[pair.id+"B"]];
        const original=equal(values[0],pair.original.answer);
        const edited=equal(values[1],pair.edited.answer);
        const attempted=values.filter(value=>numeric(value)!==null).length;
        return {pair,values,original,edited,attempted};
    });
}

export function parseAnswers(text,suite) {
    const fenced=text.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    let values;
    try {values=JSON.parse(fenced ? fenced[1] : text);}
    catch {throw new Error("Paste a JSON object with answer IDs as keys, or a single fenced JSON block.");}
    if (!values || Array.isArray(values) || typeof values!=="object") throw new Error("Answers must be in a JSON object.");
    const ids=new Map(suite.flatMap(pair=>[[pair.original.promptId,pair.id+"A"],[pair.edited.promptId,pair.id+"B"]]));
    const unknown=Object.keys(values).filter(key=>!ids.has(key));
    if (unknown.length) throw new Error("Unknown answer IDs: "+unknown.slice(0,5).join(", ")+". Copy the prompt for this run.");
    const invalid=Object.keys(values).filter(key=>numeric(values[key])===null);
    if (invalid.length) throw new Error("Use numbers, decimal strings or fraction strings for "+invalid.slice(0,5).join(", ")+". Omit unanswered IDs.");
    if (!Object.keys(values).length) throw new Error("Add at least one answer.");
    return Object.fromEntries(Object.entries(values).map(([key,value])=>[ids.get(key),value]));
}

export function promptFor(suite) {
    const instructions="Solve each numbered math problem independently. Return only a JSON object with the listed Q IDs as keys. Use exact fractions as strings where needed. Give bare numbers or fraction strings, with no units. Omit questions you cannot answer.";
    const items=suite.flatMap(pair=>[pair.original,pair.edited]).sort((a,b)=>a.promptId.localeCompare(b.promptId));
    return instructions+"\n\n"+items.map(problem=>problem.promptId+". "+problem.text).join("\n\n");
}
