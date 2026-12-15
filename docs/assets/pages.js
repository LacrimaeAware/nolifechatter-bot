(async function () {
  "use strict";
  const form = document.getElementById("archive-search");
  if (!form) return;
  const phrase = document.getElementById("phrase");
  const author = document.getElementById("author");
  const status = document.getElementById("results-status");
  const results = document.getElementById("search-results");
  let messages;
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
    const max = Math.max(1,...lines.map(g => g.hits));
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
      bar.style.width=(100*hits/max)+"%";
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
    insight.textContent = total===0 ? "No non-bot messages match. Try a shorter phrase."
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
      text.textContent = message.text;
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
    search();
    form.addEventListener("submit", event => { event.preventDefault(); search(); });
    author.addEventListener("change", search);
    phrase.addEventListener("input", search);
  } catch (_) {
    status.textContent = "The sample could not load. Reload this page or read the command walkthrough below.";
    form.querySelector("button").disabled = true;
  }
})();
