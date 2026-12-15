(async function () {
  "use strict";
  const form = document.getElementById("archive-search");
  if (!form) return;
  const phrase = document.getElementById("phrase");
  const author = document.getElementById("author");
  const status = document.getElementById("results-status");
  const results = document.getElementById("search-results");
  const byId = id=>document.getElementById(id);
  let byShare = false;
  let messages;
  const sections = [...document.querySelectorAll("main > section")];
  const routes = [...document.querySelectorAll('.site-header nav a[href^="#"]')];
  // The build runs the real ~saidmost query. The free-text archive
  // below deliberately also matches partial words.
  const data = byId("rank-data");
  const ranks = data && JSON.parse(data.textContent);
  if (ranks) {
    const word = byId("word");
    word.replaceChildren(...Object.keys(ranks).map(key => new Option(key, key)));
    word.disabled = false;
    function rank() {
      const rows = ranks[word.value];
      const list = byId("ranking");
      list.replaceChildren();
      for (const [name, count] of rows) {
        const row = document.createElement("div");
        const meter = document.createElement("span");
        meter.setAttribute("aria-hidden", "true");
        meter.style.width = (100 * count / rows[0][1]) + "%";
        const label = document.createElement("span");
        label.textContent = name;
        const value = document.createElement("strong");
        value.textContent = count;
        row.append(label, meter, value);
        list.append(row);
      }
    }
    word.addEventListener("change", rank);
    rank();
  }
  function openSection() {
    if (location.hash === "#main") return;
    const selected=sections.find(section=>section.id===location.hash.slice(1)) || sections[0];
    for (const section of sections) section.hidden=section!==selected;
    for (const link of routes) {
      if (link.hash==="#"+selected.id) link.setAttribute("aria-current","page");
      else link.removeAttribute("aria-current");
    }
    window.scrollTo(0,0);
  }
  openSection();
  window.addEventListener("hashchange",openSection);
  function showExample(term) {
    const target = byId("speaker-map");
    const output = byId("example-text");
    const cards = [];
    target.replaceChildren();
    const authors = ["chatter_01", "chatter_03"];
    const counts = [];
    const rates = [];
    for (const name of authors) {
      const data=messages.filter(item=>item.author===name);
      const matches = data.map(m=>m.text.toLowerCase().includes(term));
      const n=matches.filter(Boolean).length;
      counts.push(n);
      rates.push((100*n/data.length).toFixed(1));
      const label = document.createElement("div");
      label.className="author-line";
      const title=document.createElement("b");
      title.textContent=name;
      const stat=document.createElement("span");
      stat.textContent=n+" of "+data.length+" · "+(100*n/data.length).toFixed(1)+"%";
      label.append(title,stat);
      const map = document.createElement("div");
      map.className="message-line";
      map.setAttribute("role","listbox");
      map.setAttribute("aria-label",name+" messages. Use arrow keys to inspect.");
      let current=Math.max(0,matches.indexOf(true));
      const marks=data.map((m,index)=>{
        const btn=document.createElement("button");
        btn.className=matches[index]?"found":"";
        btn.type="button";
        btn.setAttribute("role","option");
        btn.setAttribute("aria-label","Message "+(index+1)+" of "+data.length+(matches[index]?", match":""));
        btn.style.setProperty("--delay",index*11+"ms");
        btn.tabIndex=index===current?0:-1;
        function reveal(){
          marks[current].tabIndex=-1;
          current=index;
          btn.tabIndex=0;
          for(const b of target.querySelectorAll('[aria-selected="true"]'))b.setAttribute("aria-selected","false");
          btn.setAttribute("aria-selected","true");
          output.textContent=name+"   ·   "+m.text;
        }
        btn.addEventListener("focus",reveal);
        btn.addEventListener("click",reveal);
        btn.addEventListener("keydown",event=>{
          const cols=getComputedStyle(map).gridTemplateColumns.split(" ").length;
          const delta={ArrowRight:1,ArrowLeft:-1,ArrowDown:cols,ArrowUp:-cols}[event.key];
          if(!delta)return;
          event.preventDefault();
          marks[(index+delta+data.length)%data.length].focus();
        });
        map.append(btn);
        return btn;
      });
      target.append(label,map);
      cards.push(marks);
    }
    byId("subject").textContent=term;
    byId("answer").textContent=counts[0]===counts[1]
      ?counts[0]+" mentions each. That’s "+rates[1]+"% of chatter_03’s messages and "+rates[0]+"% of chatter_01’s."
      :"The term appears in "+rates[0]+"% of chatter_01’s messages and "+rates[1]+"% of chatter_03’s.";
    (cards[0].find(m=>m.classList.contains("found")) || cards[0][0]).click();
    document.querySelector(".message-map").hidden=false;
  }
  const board = document.getElementById("match-chart");
  const insight = document.getElementById("match-answer");
  function compare(query) {
    const groups = new Map();
    let sample=0;
    for (const row of messages) {
      if(row.author==="examplebot")continue;
      sample++;
      if (!groups.has(row.author)) groups.set(row.author, {name: row.author, n: 0, hits: 0});
      const g = groups.get(row.author);
      g.n++;
      if (!query || row.text.toLocaleLowerCase().includes(query)) g.hits++;
    }
    const lines = [...groups.values()].sort((a,b) => b.hits-a.hits || a.name.localeCompare(b.name));
    const amount=g=>byShare ? g.hits/g.n : g.hits;
    const max = Math.max(byShare ? 0.00001 : 1,...lines.map(amount));
    let total = 0;
    board.replaceChildren();
    for (const {name,n,hits} of lines) {
      total += hits;
      const row = document.createElement("button");
      row.type = "button";
      row.setAttribute("aria-pressed",String(author.value === name));
      row.setAttribute("aria-label",name+" · "+hits+" of "+n+" messages. Toggle author filter.");
      const tag = document.createElement("span");
      tag.textContent = name;
      const meter=document.createElement("span"), bar=document.createElement("i");
      meter.className="sample-line";
      bar.style.width=(100*amount({hits,n})/max)+"%";
      meter.append(bar);
      const count=document.createElement("span");
      count.textContent=hits+" / "+n;
      const rate=document.createElement("span");
      rate.textContent=(100*hits/n).toFixed(1)+"%";
      row.append(tag,meter,count,rate);
      row.onclick=()=>{
        author.value=author.value===name?"":name;
        search();
        board.querySelectorAll("button")[lines.findIndex(g=>g.name===name)].focus({preventScroll:true});
      };
      board.append(row);
    }
    const exact = Object.hasOwn(ranks || {}, query)
      ? ranks[query].reduce((sum, row) => sum + row[1], 0) : null;
    insight.textContent = exact && total > exact
      ? "The bot counts "+exact+" messages. Including partial words and chat commands brings the total to "+total+"."
      : total===0 ? "No non-bot messages match. Try a shorter phrase."
      : lines[0].hits===lines[1].hits && lines[0].n!==lines[1].n
      ? lines[0].name+" and "+lines[1].name+" have the same number of matching messages. The shares differ because one person wrote more messages overall."
      : total+" of "+sample+" non-bot messages match. A single message can change the percentage sharply for authors with short histories.";
  }
  function search() {
    const query = phrase.value.trim().toLocaleLowerCase();
    compare(query);
    const matches = messages.filter(message =>
      (!author.value || message.author === author.value) &&
      (!query || message.text.toLocaleLowerCase().includes(query))
    );
    results.replaceChildren();
    const shown = matches.slice(0, 12);
    status.textContent = matches.length
      ? matches.length + " matching " + (matches.length === 1 ? "message" : "messages") + (matches.length > shown.length ? " · showing the first " + shown.length : "")
      : "No matches. Try another phrase or choose Everyone.";
    for (const message of shown) {
      const item = document.createElement("li");
      const metadata = document.createElement("div");
      metadata.className = "message-meta";
      const name = document.createElement("strong");
      name.textContent = message.author;
      metadata.append(name, document.createTextNode(message.date + " " + message.time));
      const text = document.createElement("p");
      const start = message.text.toLocaleLowerCase().indexOf(query);
      if (query && start >= 0) {
        const hit = document.createElement("mark");
        hit.textContent = message.text.slice(start, start + query.length);
        text.append(message.text.slice(0, start), hit, message.text.slice(start + query.length));
      } else {
        text.textContent = message.text;
      }
      item.append(metadata, text);
      results.append(item);
    }
  }
  try {
    const embedded=document.getElementById('sample-log');
    if (embedded) messages = JSON.parse(embedded.textContent);
    else {
      const response = await fetch("assets/sample-archive.json");
      if (!response.ok) throw new Error("Sample unavailable");
      messages = await response.json();
    }
    showExample("sourdough");
    for(const button of byId("topics").querySelectorAll("button"))button.onclick=()=>{
      for(const el of byId("topics").querySelectorAll("button"))el.setAttribute("aria-pressed",el===button);
      showExample(button.textContent);
    };
    byId("explore").onclick = () => {
      phrase.value = byId("word").value;
      author.value = "";
      search();
    };
    byId("to-archive").onclick=()=>{
      phrase.value=byId("subject").textContent;
      author.value="";
      search();
      phrase.focus();
      form.scrollIntoView({block: "center"});
    };
    for(const button of byId("kind").querySelectorAll("button"))button.onclick=()=>{
      byShare=button.value==="rate";
      for(const el of byId("kind").querySelectorAll("button"))el.setAttribute("aria-pressed",el===button);
      byId("legend").textContent=byShare?"Bars show the matching share for each author.":"Bars show message counts.";
      const old=[...board.querySelectorAll("i")].map(el=>el.style.width);
      compare(phrase.value.trim().toLocaleLowerCase());
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        [...board.querySelectorAll("i")].forEach((el,i)=>el.animate([{width:old[i]},{width:el.style.width}],{duration:380,easing:"ease-out"}));
      }
    };
    search();
    form.addEventListener("submit", event => { event.preventDefault(); search(); });
    author.addEventListener("change", search);
    phrase.addEventListener("input", search);
  } catch (_) {
    status.textContent = "The sample could not load. Reload this page or read the command walkthrough below.";
    form.querySelector("button").disabled = true;
  }
})();
