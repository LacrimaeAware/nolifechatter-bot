// Keep the full Markdown documents available without JavaScript and in print.
(function () {
  "use strict";
  const doc = document.querySelector(".document-content");
  const list = doc.querySelector("#command-list");
  const selector = list ? "h2:not(#command-list), h3" : "h2";
  const headings = [...doc.children].filter(el => el.matches(selector));
  if (headings.length < 3 || (!list && doc.textContent.length < 2500)) return;

  if (list) {
    doc.classList.add("commands");
    // Hide the Markdown jump list when the topic picker replaces it.
    list.dataset.inactive = "";
    list.nextElementSibling.dataset.inactive = "";
  }
  const topics = headings.map(heading => {
    const nodes = [heading];
    for (let el = heading.nextElementSibling; el && !el.matches(selector); el = el.nextElementSibling) {
      nodes.push(el);
    }
    const rows = nodes.flatMap(el => [...el.querySelectorAll("tbody tr")]);
    return {heading, nodes, rows};
  });
  const controls = document.createElement("div");
  controls.className = "topic-controls";
  const label = document.createElement("label");
  const select = document.createElement("select");
  label.append("Topic", select);
  controls.append(label);
  for (const heading of headings) select.add(new Option(heading.textContent, heading.id));
  select.add(new Option("All topics", "all-topics"));
  const search = document.createElement("input");
  const status = document.createElement("p");
  if (list) {
    search.type = "search";
    search.placeholder = "Try ~saidmost or translate";
    const query = document.createElement("label");
    query.append("Search all commands", search);
    controls.append(query);
    status.setAttribute("role", "status");
    status.className = "query-status";
    headings[0].before(controls, status);
  } else {
    headings[0].before(controls);
  }

  function render() {
    const term = search.value.trim().toLowerCase();
    doc.classList.toggle("one-topic", select.value !== "all-topics");
    let count = 0;
    for (const {heading, nodes, rows} of topics) {
      let matches = 0;
      for (const row of rows) {
        const hit = !term || row.textContent.toLowerCase().includes(term);
        row.toggleAttribute("data-inactive", !hit);
        if (hit) matches++;
      }
      count += matches;
      const show = term ? matches > 0 : select.value === heading.id || select.value === "all-topics";
      for (const el of nodes) el.toggleAttribute("data-inactive", !show);
    }
    status.textContent = !term ? "" : count === 0 ? "No matches. Try another name or a shorter term."
      : count === 1 ? "1 matching command" : count + " matching commands";
  }
  function navigate() {
    const fragment = location.hash.slice(1);
    const target = document.getElementById(fragment);
    const topic = topics.find(t => t.nodes.some(el => el.contains(target)));
    select.value = fragment === "all-topics" ? fragment : (topic || topics[0]).heading.id;
    search.value = "";
    render();
    if (topic || fragment === "all-topics" || fragment === "command-list") {
      (topic && target !== topic.heading ? target : controls).scrollIntoView();
    }
  }
  select.addEventListener("change", () => {
    if (location.hash !== "#" + select.value) history.pushState(null, "", "#" + select.value);
    navigate();
  });
  search.addEventListener("input", () => {
    if (search.value.trim()) select.value = "all-topics";
    else return navigate();
    render();
  });
  window.addEventListener("hashchange", navigate);
  window.addEventListener("popstate", navigate);
  navigate();
})();
