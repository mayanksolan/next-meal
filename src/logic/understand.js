// Turns what the phone heard into one request. Pure functions.
// Hindi dish names come back spelled many ways, so words are compared by sound.
export function sound(w) {
  return w
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z]/g, '')
    .replace(/ph/g, 'f')
    .replace(/([bcdgjkpt])h/g, '$1')
    .replace(/sh/g, 's')
    .replace(/ck|q/g, 'k')
    .replace(/c/g, 'k')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/au/g, 'o')
    .replace(/ei|ai|ay|ey/g, 'e')
    .replace(/ee|ea|y$/g, 'i')
    .replace(/oo|ou/g, 'u')
    .replace(/(.)\1+/g, '$1')
    .replace(/h$/, '');
}
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
const alike = (a, b) => {
  const n = Math.max(a.length, b.length);
  return n ? 1 - distance(a, b) / n : 0;
};
const words = (t) =>
  t
    .toLowerCase()
    .replace(/[’']/g, '')
    .split(/[^a-z]+/)
    .filter(Boolean);
// "Aloo gobi ka sandwich" is an aloo gobi sandwich.
const joined = (t) => words(t).filter((w) => !['ka', 'ki', 'ke'].includes(w));

// Things made with many fillings. The filling makes it another dish: aloo sandwich, aloo gobi sandwich.
const FILLED = new Set('sandwich sandwiches toast paratha parantha chilla cheela'.split(' '));
const FILLING = new Set(
  'aloo aalu alu allu potato tomato tamatar matar mutter peas paneer gobi gobhi methi palak mooli pyaaz pyaz pyaj onion cheese corn egg anda besan moong dal daal sooji suji veg vegetable masala chutney kheera cucumber butter jam chocolate mushroom beans gajar lauki avocado'.split(
    ' ',
  ),
);
const fillings = (name) =>
  joined(name).some((w) => FILLED.has(w))
    ? joined(name)
        .filter((w) => FILLING.has(w))
        .map(sound)
    : [];
// Every name a dish goes by, leaving out other names that have a filling its own name does not.
export const namesOf = (d) => [
  d.name,
  ...d.aka.filter((n) => {
    const own = joined(d.name).map(sound);
    return fillings(n).every((f) => own.includes(f)) || !fillings(d.name).length;
  }),
];

// Everyday words that sound close to a dish. They never start or make up a dish on their own.
const PLAIN = new Set(
  'a an the and or for of on in it its is are was we i you me my our us have has had do does did not no yes ok okay please can could what whats when where why how which that this these those one some any something else show tell make made making cook cooked cooking lets let want today tomorrow yesterday lunch dinner breakfast calendar done sab theek hai kya aaj kal last time go good sounds sound like at home bought finished over left leftovers quick another different change with morning night tonight raat subah dopahar nashta nashte mein'.split(
    ' ',
  ),
);

function scan(text, dishes) {
  const ws = joined(text),
    hits = [];
  for (const dish of dishes)
    if (!dish.hidden)
      for (const name of namesOf(dish)) {
        const nw = joined(name),
          target = nw.map(sound).join('');
        for (let i = 0; i + nw.length <= ws.length; i++) {
          const part = ws.slice(i, i + nw.length);
          if (part.every((w) => PLAIN.has(w)) || (nw.length === 1 && PLAIN.has(part[0]))) continue;
          const each = nw.map((w, k) => alike(sound(w), sound(part[k])));
          const score = alike(target, part.map(sound).join(''));
          if (score >= (target.length <= 4 ? 0.99 : 0.75) && Math.min(...each) >= 0.5)
            hits.push({ dish, i, n: nw.length, score });
        }
      }
  hits.sort((a, b) => b.n * b.score - a.n * a.score);
  const used = new Set(),
    out = [];
  for (const h of hits) {
    const span = Array.from({ length: h.n }, (_, k) => h.i + k);
    if (span.some((k) => used.has(k)) || out.some((o) => o.dish === h.dish)) continue;
    span.forEach((k) => used.add(k));
    out.push(h);
  }
  return out.sort((a, b) => a.i - b.i);
}
export const findDishes = (text, dishes) => scan(text, dishes).map((h) => h.dish);

// Words around a dish that are not a dish: "with roti", "ban raha hai".
const AROUND = new Set(
  'makke makki sirf were thats im ill id am be going gonna will would all also too only just both plus sir ji hum ham log ban bana banao banaya banayenge banega banegi raha rahi rahe hain ho ka ki ke ko se sabji sabzi subji subzi dish dishes dal daal roti rotis rice chawal chapati phulka salad raita dahi curd papad achar pickle masala wali wala tadka fry dry gravy bread'.split(
    ' ',
  ),
);
const FOOD = new Set(
  'bread aloo aalu alu allu potato potatoes tomato tomatoes tamatar matar mutter peas paneer gobi gobhi bhindi okra palak methi baingan lauki tori turai karela kaddu mushroom beans gajar mooli arbi chana dal daal masoor moong rajma paratha parantha halwa kofta curry sabji sabzi pulao biryani khichdi kheer dosa idli sambar'.split(
    ' ',
  ),
);
const isName = (w) => !PLAIN.has(w) && !AROUND.has(w);
// Dishes that were named but are not on the list: "tomato aloo" in "lobiya and tomato aloo".
function newNames(text, hits) {
  const taken = new Set(hits.flatMap((h) => Array.from({ length: h.n }, (_, k) => h.i + k))),
    out = [];
  let run = [],
    known = false,
    runs = [];
  const endRun = () => {
    while (run.length && !isName(run[0]) && !FOOD.has(run[0])) run.shift();
    while (run.length && !isName(run.at(-1)) && !FOOD.has(run.at(-1))) run.pop();
    if (run.some(isName)) runs.push(run);
    run = [];
  };
  const endPart = () => {
    endRun();
    for (const r of runs)
      if (!known || (r.length > 1 && r.some((w) => FOOD.has(w)))) out.push(r.join(' '));
    runs = [];
    known = false;
  };
  joined(text).forEach((w, i) => {
    if (['and', 'aur', 'with', 'plus'].includes(w)) endPart();
    else if (taken.has(i)) {
      known = true;
      endRun();
    } else if (PLAIN.has(w)) endRun();
    else run.push(w);
  });
  endPart();
  return out;
}

// "Aloo gobi sandwich" when only aloo sandwich is on the list. Gives the new name and the words it covers.
function newFilling(text, hits) {
  const ws = joined(text);
  for (let end = 0; end < ws.length; end++)
    if (FILLED.has(ws[end])) {
      let from = end;
      while (from > 0 && FILLING.has(ws[from - 1])) from--;
      if (from < end && !hits.some((h) => h.i <= from && h.i + h.n > end))
        return { name: ws.slice(from, end + 1).join(' '), from, end };
    }
  return null;
}
// What someone says they ate, in "breakfast is cornflakes". Questions name nothing.
const ASKING =
  / (kya|what|whats|which|suggest|suggestion|idea|ideas|batao|tell|option|options|konsa|kaunsa|quick|else|another|different|other|change|next) /;
const FILLER = new Set(
  'add save put log write eat eating ate eaten having khaya khayi khaye khaenge khayenge liye tha thi the hua hui he she they mummy papa ghar pe par ab abhi was were from as had so um uh hmm actually today'.split(
    ' ',
  ),
);
export function newBreakfast(text) {
  const t = ' ' + words(text).join(' ') + ' ';
  if (ASKING.test(t)) return null;
  const name = newNames(
    joined(text)
      .filter((w) => !FILLER.has(w))
      .join(' '),
    [],
  )[0];
  return name && name.split(' ').length <= 4 ? name : null;
}

const VEG = {
  lauki: ['lauki', 'ghiya', 'bottle gourd'],
  gobi: ['gobi', 'cauliflower'],
  'shimla mirch': ['shimla mirch', 'capsicum'],
  baingan: ['baingan', 'brinjal', 'eggplant'],
  beans: ['beans'],
  paneer: ['paneer'],
  palak: ['palak', 'spinach'],
  sarson: ['sarson', 'mustard'],
  gajar: ['gajar', 'carrot', 'carrots'],
};
export function findVeg(text, dishes) {
  const ws = words(text).map(sound),
    names = new Set([...Object.keys(VEG), ...dishes.flatMap((d) => d.veg)]);
  return [...names].filter((v) =>
    (VEG[v] ?? [v]).some((n) => {
      const nw = words(n).map(sound);
      return ws.some(
        (_, i) => i + nw.length <= ws.length && nw.every((w, k) => alike(w, ws[i + k]) >= 0.75),
      );
    }),
  );
}

const has = (t, re) => re.test(t);
export function readMeal(text) {
  const t = ' ' + words(text).join(' ') + ' ';
  return has(t, / (breakfast|nashta|nashte|morning|subah) /)
    ? 'breakfast'
    : has(t, / (dinner|raat|night|tonight) /)
      ? 'dinner'
      : has(t, / (lunch|dopahar) /)
        ? 'lunch'
        : undefined;
}
function one(text, dishes) {
  const t = ' ' + words(text).join(' ') + ' ';
  const all = scan(text, dishes),
    fresh = has(t, / (when|last|not|no|except|dont) /) ? null : newFilling(text, all);
  const hits = fresh ? all.filter((h) => h.i + h.n <= fresh.from || h.i > fresh.end) : all,
    found = hits.map((h) => h.dish.id),
    sure = hits.length ? Math.min(...hits.map((h) => h.score)) : 1;
  const day = has(t, / tomorrow /) ? 1 : has(t, / yesterday /) ? -1 : 0;
  // "Today we had" is about today, whichever day is on screen.
  const now = !day &&
    has(t, / (today|aaj|was|had|ate|khaya|khayi|khaye|tha|thi) | (breakfast|nashta) (is|hai) /) && {
      now: true,
    };
  const r = (type, more = {}) => ({ sure, value: { type, ...more } });
  if (has(t, / undo | take that back | that was wrong /)) return r('undo');
  if (has(t, / (stop|cancel|close|bye|thank you|thanks) /)) return r('stop');
  // Food not cooked at home. Ordering comes first: "bahar se mangwaya" is a delivery.
  const how = has(
    t,
    / (order|ordered|ordering|deliver|delivered|delivery|takeaway|takeout|take away|swiggy|zomato|mangwaya|mangaya|mangwa|manga|mangao|mangwayenge|mangayenge) /,
  )
    ? 'order'
    : has(
          t,
          / (ate|eat|eating|went|go|going|had|have|having|dine|dining) ([a-z]+ )?(out|outside) | (restaurant|dhaba|bahar|baahar) /,
        )
      ? 'out'
      : null;
  if (how && !has(t, / (not|dont|when) /))
    return r('away', {
      how,
      day,
      meal: readMeal(text),
      past: has(t, / (ate|had|went|ordered|delivered|khaya|mangwaya|mangaya|yesterday) /),
    });
  if (has(t, / when | last (time|make|made) /) && found.length) return r('last', { dishes: found });
  if (
    has(t, / (bought|have|got|brought|laye|at home) /) &&
    !fresh &&
    !has(
      t,
      / (leftover|leftovers|lunch|dinner|breakfast|nashta|nashte|had|sandwich|paratha|toast|chilla) /,
    )
  ) {
    const veg = findVeg(text, dishes);
    if (veg.length) return r('bought', { veg });
    const m = t.match(/ (?:bought|brought|got) (?:some |a |the )?([a-z]+(?: [a-z]+)?) $/);
    if (m && !found.length) return r('unknownVeg', { name: m[1] });
  }
  if (has(t, / (finished|over|khatam|gone|used up) /) && findVeg(text, dishes).length)
    return r('finished', { veg: findVeg(text, dishes) });
  if (has(t, / (leftover|leftovers|left over|bacha|bacha hua) /)) return r('leftovers');
  if (found.length && has(t, / (not|no|except|dont) /)) return r('reject', { dishes: found });
  if (fresh && !found.length)
    return r('newBreakfast', { name: fresh.name, day, meal: readMeal(text), ...now });
  if (found.length) {
    const more = fresh ? [fresh.name] : newNames(text, hits),
      doing = has(t, / (making|cooking|made|cooked|bana|banaya|ban rah[aei]) /);
    return r('make', {
      dishes: found,
      day,
      meal: readMeal(text),
      ...(more.length && { more }),
      ...(doing && { doing }),
      ...now,
    });
  }
  const eaten = has(t, / (breakfast|nashta|nashte) /) && newBreakfast(text);
  if (eaten) return r('newBreakfast', { name: eaten, day, meal: 'breakfast', ...now });
  if (has(t, / (quick|fast|easy|jaldi) /)) return r('quick');
  if (has(t, / (cook|bhaiya|didi) /) && has(t, / (tell|summary|say|batao) /)) return r('cook');
  if (has(t, / (else|another|different|other|change|aur|next) /))
    return {
      sure,
      value: has(t, / (sabji|sabzi|subji|subzi|vegetable) /)
        ? { type: 'other', role: 'sabji' }
        : has(t, / (dal|daal|dahl|doll) /)
          ? { type: 'other', role: 'dal' }
          : { type: 'other' },
    };
  if (has(t, / (breakfast|nashta|nashte) /)) return r('breakfast', { ...(day && { day }), ...now });
  if (has(t, / (due|kya|what|whats|lunch|suggest) /)) return r('due');
  const m = t.match(/ (?:make|made|making|cook) (?:some |a |the )?([a-z]+(?: [a-z]+){0,3}) $/);
  if (m && !words(m[1]).every((w) => PLAIN.has(w)))
    return r('newDish', { name: m[1].replace(/ (today|tomorrow|yesterday)$/, '') });
  const named = newNames(text, [])[0];
  if (named?.includes(' ') && named.split(' ').some((w) => FOOD.has(w)))
    return r('newDish', { name: named });
  if (
    has(
      t,
      / (yes|yeah|yep|haan|han|ha|ok|okay|sure|making this|make this|make it|sounds good|good|theek|done) /,
    )
  )
    return r('yes');
  if (has(t, / (no|nope|nahi|nahin) /)) return r('other');
  return r('unknown');
}

// `heard` is the list of guesses from the phone, best first.
export function understand(heard, dishes) {
  const all = heard.map((t) => one(t, dishes)),
    vague = new Set(['unknown', 'newDish', 'unknownVeg']);
  const clear = all.filter((x) => !vague.has(x.value.type));
  // One guess caught the new dish and another only heard "breakfast".
  const eaten = all.find((x) => x.value.type === 'newBreakfast');
  if (eaten && clear.every((x) => x === eaten || x.value.type === 'breakfast')) return eaten.value;
  if (clear.length) return clear.reduce((a, b) => (b.sure > a.sure + 0.1 ? b : a)).value;
  return (all.find((x) => x.value.type !== 'unknown') ?? { value: { type: 'unknown' } }).value;
}
