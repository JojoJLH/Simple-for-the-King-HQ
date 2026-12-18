(() => {
  const bands = {
    sftk: "Simple for the King",
    sister: "Sister Band",
  };
  const profilesKey = "sftk.demo-profiles";
  const activeProfileKey = "sftk.active-demo-profile";
  const readList = (key) => {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (error) {
      console.error(`Could not read ${key} from local storage.`, error);
      return [];
    }
  };
  const saveList = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Could not save ${key} to local storage.`, error);
      window.alert("Couldn't save that on this device. Check your browser storage settings and try again.");
      return false;
    }
  };
  const getBandData = (section) => {
    const stored = readList(`sftk.${activeBand.id}.${section}`);
    if (stored.length || activeBand.id !== "sftk") return stored;
    return readList(`sftk.${section}`);
  };
  const saveBandData = (section, value) => saveList(`sftk.${activeBand.id}.${section}`, value);
  let profiles = readList(profilesKey).filter((profile) => profile && typeof profile.name === "string" && bands[profile.band]);
  let selectedProfileId = null;
  try {
    selectedProfileId = localStorage.getItem(activeProfileKey);
  } catch (error) {
    console.error("Could not read the selected demo profile.", error);
  }
  let activeProfile = profiles.find((profile) => profile.id === selectedProfileId) || null;
  let activeBand = { id: activeProfile ? activeProfile.band : "sftk" };
  const overlay = document.getElementById("account-overlay");
  const accountForm = document.getElementById("account-form");
  const profileList = document.getElementById("saved-profile-list");
  const profilePicker = document.getElementById("saved-profiles");
  const openAccountPicker = () => {
    overlay.hidden = false;
    profilePicker.hidden = profiles.length === 0;
    profileList.innerHTML = profiles.map((profile) => `
      <button class="saved-profile-button" type="button" data-profile-id="${escapeHtml(profile.id)}">
        <span>${escapeHtml(profile.name.slice(0, 2).toUpperCase())}</span>
        <span><strong>${escapeHtml(profile.name)}</strong><small>${escapeHtml(bands[profile.band])}</small></span>
      </button>`).join("");
    profileList.querySelectorAll("[data-profile-id]").forEach((button) => button.addEventListener("click", () => {
      activateProfile(profiles.find((profile) => profile.id === button.dataset.profileId));
    }));
  };
  const activateProfile = (profile) => {
    if (!profile) return;
    activeProfile = profile;
    activeBand = { id: profile.band };
    try {
      localStorage.setItem(activeProfileKey, profile.id);
    } catch (error) {
      console.error("Could not save the selected demo profile.", error);
    }
    overlay.hidden = true;
    databaseName = activeBand.id === "sftk" ? "sftk-studio" : "sftk-studio-sister";
    updateProfile();
    loadBandWorkspace();
  };
  const updateProfile = () => {
    const bandName = bands[activeBand.id];
    document.getElementById("sidebar-band-name").textContent = bandName;
    document.getElementById("top-band-name").textContent = bandName;
    document.querySelectorAll("[data-band-name]").forEach((node) => { node.textContent = bandName; });
    const initials = bandName === bands.sftk ? "K" : "S";
    document.getElementById("band-avatar").textContent = initials;
    document.getElementById("chat-band-avatar").textContent = initials;
    document.getElementById("profile-name").textContent = activeProfile ? activeProfile.name : "Band member";
    document.getElementById("profile-band").textContent = `${bandName} · demo`;
    document.getElementById("profile-avatar").textContent = activeProfile ? activeProfile.name.slice(0, 2).toUpperCase() : "SF";
    document.getElementById("profile-avatar").setAttribute("aria-label", activeProfile ? activeProfile.name : "Band member");
  };
  document.querySelectorAll('input[name="account-band"]').forEach((input) => input.addEventListener("change", () => {
    document.querySelectorAll(".band-choice").forEach((choice) => choice.classList.toggle("selected", choice.contains(input) && input.checked));
  }));
  accountForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("account-name").value.trim();
    const band = accountForm.querySelector('input[name="account-band"]:checked').value;
    if (!name || !bands[band]) return;
    const profile = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name, band };
    const nextProfiles = [...profiles, profile];
    if (saveList(profilesKey, nextProfiles)) {
      profiles = nextProfiles;
      activateProfile(profile);
    }
  });
  document.getElementById("switch-band-button").addEventListener("click", openAccountPicker);
  document.getElementById("profile-menu-button").addEventListener("click", openAccountPicker);
  document.getElementById("new-profile-button").addEventListener("click", () => {
    profilePicker.hidden = true;
    accountForm.reset();
    document.querySelectorAll(".band-choice").forEach((choice, index) => choice.classList.toggle("selected", index === 0));
    document.getElementById("account-name").focus();
  });
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
  const money = (amount) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
  const dateLabel = (value) => {
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
  };
  const views = ["dashboard", "messages", "releases", "studio", "merch", "setlists", "tasks", "money"];
  const titles = { dashboard: "Overview", messages: "Band chat", releases: "Song releases", studio: "Studio", merch: "Merch ideas", setlists: "Setlists", tasks: "Band tasks", money: "Band money" };
  const showView = (name) => {
    if (!views.includes(name)) return;
    document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.id === `${name}-view`));
    document.querySelectorAll(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.view === name));
    document.getElementById("current-crumb").textContent = titles[name];
    if (name === "studio") renderTakes();
    if (name === "releases") renderReleases();
    if (name === "setlists") renderSetlists();
    if (name === "tasks") renderTasks();
  };
  document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => showView(button.dataset.view)));
  document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => showView(button.dataset.go)));

  let messages = [];
  const messageList = document.getElementById("message-list");
  const renderMessages = () => {
    document.getElementById("message-count").textContent = messages.length ? `${messages.length} ${messages.length === 1 ? "message" : "messages"} · saved on this device` : "Your band's private message board";
    messageList.innerHTML = messages.length ? messages.map((message) => `
      <article class="message-item">
        <div class="message-meta"><span>${escapeHtml(message.author || "Band member")}</span><time>${escapeHtml(message.time)}</time></div>
        <div class="message-bubble">${escapeHtml(message.text)}</div>
      </article>`).join("") : `<div class="messages-empty"><span>◌</span><strong>It's quiet in here. For now.</strong><p>Start a thread with a lyric, an idea, or anything the band should remember.</p></div>`;
    messageList.scrollTop = messageList.scrollHeight;
    const preview = document.querySelector(".chat-preview");
    const latest = messages[messages.length - 1];
    if (latest) {
      preview.innerHTML = `<div class="message-preview"><div class="message-meta"><span>${escapeHtml(latest.author || "Band member")}</span><time>${escapeHtml(latest.time)}</time></div><div class="message-bubble">${escapeHtml(latest.text)}</div></div><button class="button button-outline" data-go="messages">Open the band chat <span>↗</span></button>`;
      preview.querySelector("[data-go]").addEventListener("click", () => showView("messages"));
    } else {
      preview.innerHTML = `<div class="empty-art chat-empty-art"><span>✳</span><i></i><b></b></div><strong>Your next great idea could start with a message.</strong><p>Drop a lyric, a voice note, or a “what if?” in the band chat.</p><button class="button button-outline" data-go="messages">Write the first message <span>↗</span></button>`;
      preview.querySelector("[data-go]").addEventListener("click", () => showView("messages"));
    }
  };
  document.getElementById("message-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = document.getElementById("message-input");
    const text = input.value.trim();
    if (!text) return;
    messages.push({ text, author: activeProfile ? activeProfile.name : "Band member", time: new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date()) });
    if (saveBandData("messages", messages)) {
      input.value = "";
      renderMessages();
    } else {
      messages.pop();
    }
  });
  renderMessages();

  let ideas = [];
  let pendingIdea = null;
  const ideaList = document.getElementById("idea-list");
  const renderIdeas = () => {
    document.getElementById("overview-ideas").innerHTML = `${ideas.length} <span>ideas</span>`;
    document.getElementById("idea-count").textContent = ideas.length;
    ideaList.innerHTML = ideas.length ? ideas.map((idea) => `
      <article class="idea-card">
        <button class="idea-remove" type="button" data-delete-idea="${escapeHtml(idea.id)}" aria-label="Remove ${escapeHtml(idea.title)}" title="Remove idea">×</button>
        <div class="idea-card-top"><span class="idea-card-icon">✳</span><span class="idea-card-tag">${escapeHtml(idea.item)}</span></div>
        <h3>${escapeHtml(idea.title)}</h3><p>${escapeHtml(idea.copy)}</p>
      </article>`).join("") : `<div class="empty-card" style="grid-column:1/-1"><span>✳</span><strong>A blank canvas</strong><p>Make an idea and save the ones that feel like your band.</p></div>`;
    ideaList.querySelectorAll("[data-delete-idea]").forEach((button) => button.addEventListener("click", () => {
      const next = ideas.filter((idea) => idea.id !== button.dataset.deleteIdea);
      if (saveBandData("ideas", next)) { ideas = next; renderIdeas(); }
    }));
  };
  const ideaTemplates = [
    (theme, item) => ({ title: `${theme} after dark`, copy: `A worn-in ${item.toLowerCase()} with a tiny hand-drawn star on the front and the feeling of ${theme} tucked into the details.` }),
    (theme, item) => ({ title: `A little more ${theme}`, copy: `Keep the ${theme} spirit close: a simple, bold ${item.toLowerCase()} with a one-line lyric on the sleeve or tag.` }),
    (theme, item) => ({ title: `Found somewhere in ${theme}`, copy: `Make it look like a treasured tour find: a vintage-washed ${item.toLowerCase()}, warm ink, and a small mark only fans would recognize.` }),
  ];
  let ideaRotation = 0;
  document.getElementById("idea-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const theme = document.getElementById("idea-theme").value.trim() || "the long way home";
    const item = document.getElementById("idea-item").value;
    const suggestion = ideaTemplates[ideaRotation++ % ideaTemplates.length](theme, item);
    pendingIdea = { ...suggestion, item, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` };
    document.getElementById("idea-result-title").textContent = suggestion.title;
    document.getElementById("idea-result-copy").textContent = suggestion.copy;
    document.getElementById("idea-result").hidden = false;
  });
  document.getElementById("save-idea-button").addEventListener("click", () => {
    if (!pendingIdea) return;
    const next = [pendingIdea, ...ideas];
    if (saveBandData("ideas", next)) {
      ideas = next;
      renderIdeas();
      document.getElementById("idea-result").hidden = true;
      pendingIdea = null;
    }
  });
  renderIdeas();

  let transactions = [];
  const validTransactions = (entries) => entries.filter((entry) => (
    entry && ["income", "expense"].includes(entry.type) && Number.isFinite(Number(entry.amount))
  ));
  const totals = () => transactions.reduce((sum, entry) => {
    if (entry.type === "income") sum.income += Number(entry.amount);
    else sum.expenses += Number(entry.amount);
    return sum;
  }, { income: 0, expenses: 0 });
  const renderTransactions = () => {
    const { income, expenses } = totals();
    const balance = income - expenses;
    document.getElementById("overview-balance").textContent = money(balance);
    document.getElementById("overview-money").textContent = money(balance);
    document.getElementById("overview-income").textContent = money(income);
    document.getElementById("overview-expenses").textContent = money(expenses);
    document.getElementById("overview-money-sub").textContent = transactions.length ? `${transactions.length} ${transactions.length === 1 ? "entry" : "entries"} in your ledger` : "No income or expenses yet";
    document.getElementById("ledger-balance").textContent = money(balance);
    document.getElementById("ledger-income").textContent = money(income);
    document.getElementById("ledger-expenses").textContent = money(expenses);
    const incomeBar = document.getElementById("overview-income-bar");
    incomeBar.style.width = income + expenses > 0 ? `${Math.max(4, income / (income + expenses) * 100)}%` : "0%";
    document.getElementById("transaction-list").innerHTML = transactions.length ? transactions.slice().sort((a, b) => b.date.localeCompare(a.date)).map((entry) => `
      <div class="transaction-item">
        <span class="transaction-icon ${entry.type}">${entry.type === "income" ? "↙" : "↗"}</span>
        <div class="transaction-copy"><strong>${escapeHtml(entry.description)}</strong><small>${escapeHtml(entry.category)} · ${escapeHtml(dateLabel(entry.date))}</small></div>
        <span class="transaction-amount ${entry.type}">${entry.type === "income" ? "+" : "−"}${money(Number(entry.amount))}</span>
        <button class="delete-transaction" data-delete-transaction="${escapeHtml(entry.id)}" aria-label="Delete ${escapeHtml(entry.description)}" title="Delete transaction">×</button>
      </div>`).join("") : `<div class="empty-card"><span>$</span><strong>Your ledger starts here</strong><p>Add your first bit of band income or expense. Your entries stay on this device.</p></div>`;
    document.querySelectorAll("[data-delete-transaction]").forEach((button) => button.addEventListener("click", () => {
      const next = transactions.filter((entry) => entry.id !== button.dataset.deleteTransaction);
      if (saveBandData("transactions", next)) { transactions = next; renderTransactions(); }
    }));
  };
  let transactionType = "income";
  document.querySelectorAll(".type-choice").forEach((button) => button.addEventListener("click", () => {
    transactionType = button.dataset.type;
    document.getElementById("transaction-type").value = transactionType;
    document.querySelectorAll(".type-choice").forEach((choice) => choice.classList.toggle("selected", choice === button));
  }));
  const transactionDate = document.getElementById("transaction-date");
  transactionDate.value = new Date().toLocaleDateString("en-CA");
  document.getElementById("transaction-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const amount = Number(document.getElementById("transaction-amount").value);
    if (!Number.isFinite(amount) || amount <= 0) return;
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type: transactionType,
      description: document.getElementById("transaction-description").value.trim(),
      amount: Math.round(amount * 100) / 100,
      date: transactionDate.value,
      category: document.getElementById("transaction-category").value,
    };
    const next = [entry, ...transactions];
    if (saveBandData("transactions", next)) {
      transactions = next;
      event.target.reset();
      transactionDate.value = new Date().toLocaleDateString("en-CA");
      renderTransactions();
    }
  });
  renderTransactions();

  let releases = [];
  const releaseList = document.getElementById("release-list");
  const releaseStageOptions = ["Idea", "Writing", "Recording", "Mixing", "Ready to release", "Released"];
  const renderReleases = () => {
    document.getElementById("release-count").textContent = releases.length;
    document.getElementById("overview-releases").innerHTML = `${releases.filter((release) => release.stage !== "Released").length} <span>releases</span>`;
    document.getElementById("dashboard-releases").innerHTML = releases.length
      ? releases.slice().sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999")).slice(0, 2).map((release) => `
        <div class="mini-row"><span>♫</span><div class="mini-row-copy"><strong>${escapeHtml(release.title)}</strong><small>${escapeHtml(release.stage)}${release.date ? ` · ${escapeHtml(dateLabel(release.date))}` : ""}</small></div></div>`).join("")
      : `<div class="mini-empty">Your next release starts with a song idea.</div>`;
    releaseList.innerHTML = releases.length ? releases.slice().sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999")).map((release) => `
      <article class="panel release-card">
        <div class="release-card-top"><div><span class="release-meta">${escapeHtml(release.kind)}${release.date ? ` · ${escapeHtml(dateLabel(release.date))}` : ""}</span><h3>${escapeHtml(release.title)}</h3></div>        <span class="stage-pill ${escapeHtml(release.stage.toLowerCase().replace(/ /g, "-"))}">${escapeHtml(release.stage)}</span></div>
        ${release.notes ? `<p>${escapeHtml(release.notes)}</p>` : ""}
        <div class="release-actions"><label class="sr-only" for="stage-${escapeHtml(release.id)}">Update ${escapeHtml(release.title)} stage</label><select class="small-select" id="stage-${escapeHtml(release.id)}" data-release-stage="${escapeHtml(release.id)}">${releaseStageOptions.map((stage) => `<option ${stage === release.stage ? "selected" : ""}>${escapeHtml(stage)}</option>`).join("")}</select><button class="small-delete" type="button" data-delete-release="${escapeHtml(release.id)}" aria-label="Remove ${escapeHtml(release.title)}" title="Remove release plan">×</button></div>
      </article>`).join("") : `<div class="empty-card"><span>♫</span><strong>No release plans yet</strong><p>Add a song to start tracking its journey to release day.</p></div>`;
    releaseList.querySelectorAll("[data-release-stage]").forEach((select) => select.addEventListener("change", () => {
      const next = releases.map((release) => release.id === select.dataset.releaseStage ? { ...release, stage: select.value } : release);
      if (saveBandData("releases", next)) { releases = next; renderReleases(); }
    }));
    releaseList.querySelectorAll("[data-delete-release]").forEach((button) => button.addEventListener("click", () => {
      const next = releases.filter((release) => release.id !== button.dataset.deleteRelease);
      if (saveBandData("releases", next)) { releases = next; renderReleases(); }
    }));
  };
  document.getElementById("release-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const title = document.getElementById("release-title").value.trim();
    if (!title) return;
    const release = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      kind: document.getElementById("release-kind").value,
      date: document.getElementById("release-date").value,
      stage: document.getElementById("release-stage").value,
      notes: document.getElementById("release-notes").value.trim(),
    };
    const next = [release, ...releases];
    if (saveBandData("releases", next)) { releases = next; event.target.reset(); renderReleases(); }
  });

  let setlists = [];
  let draftSongs = [];
  const setlistDraft = document.getElementById("setlist-draft");
  const renderDraftSongs = () => {
    setlistDraft.innerHTML = draftSongs.length ? draftSongs.map((song, index) => `
      <div class="draft-song"><span>${String(index + 1).padStart(2, "0")}</span><strong>${escapeHtml(song)}</strong><button type="button" data-remove-draft-song="${index}" aria-label="Remove ${escapeHtml(song)}">×</button></div>`).join("") : `<span class="draft-hint">Add your songs in show order. You can move them later.</span>`;
    setlistDraft.querySelectorAll("[data-remove-draft-song]").forEach((button) => button.addEventListener("click", () => {
      draftSongs.splice(Number(button.dataset.removeDraftSong), 1);
      renderDraftSongs();
    }));
  };
  document.getElementById("add-setlist-song").addEventListener("click", () => {
    const input = document.getElementById("setlist-song");
    const song = input.value.trim();
    if (!song) { input.focus(); return; }
    draftSongs.push(song);
    input.value = "";
    renderDraftSongs();
    input.focus();
  });
  document.getElementById("setlist-song").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      document.getElementById("add-setlist-song").click();
    }
  });
  const renderSetlists = () => {
    document.getElementById("setlist-count").textContent = setlists.length;
    document.getElementById("dashboard-setlists").innerHTML = setlists.length
      ? setlists.slice(0, 2).map((setlist) => `<div class="mini-row"><span>≡</span><div class="mini-row-copy"><strong>${escapeHtml(setlist.name)}</strong><small>${setlist.songs.length} ${setlist.songs.length === 1 ? "song" : "songs"}</small></div></div>`).join("")
      : `<div class="mini-empty">Build a setlist for rehearsal or show night.</div>`;
    document.getElementById("setlist-list").innerHTML = setlists.length ? setlists.map((setlist) => `
      <article class="panel setlist-card">
        <div class="setlist-card-head"><h3>${escapeHtml(setlist.name)}</h3><small>${setlist.songs.length} ${setlist.songs.length === 1 ? "song" : "songs"}</small></div>
        <div class="saved-songs">${setlist.songs.map((song, index) => `<div class="setlist-song"><span>${String(index + 1).padStart(2, "0")}</span><strong>${escapeHtml(song)}</strong><button type="button" class="song-move" data-move-song="${escapeHtml(setlist.id)}:${index}:up" aria-label="Move ${escapeHtml(song)} up" ${index === 0 ? "disabled" : ""}>↑</button><button type="button" class="song-move" data-move-song="${escapeHtml(setlist.id)}:${index}:down" aria-label="Move ${escapeHtml(song)} down" ${index === setlist.songs.length - 1 ? "disabled" : ""}>↓</button></div>`).join("")}</div>
        <div class="release-actions"><button type="button" class="small-delete" data-delete-setlist="${escapeHtml(setlist.id)}" aria-label="Remove setlist ${escapeHtml(setlist.name)}">Remove setlist ×</button></div>
      </article>`).join("") : `<div class="empty-card"><span>≡</span><strong>No setlists yet</strong><p>Build one for your next rehearsal or gig.</p></div>`;
    document.getElementById("setlist-list").querySelectorAll("[data-move-song]").forEach((button) => button.addEventListener("click", () => {
      const [setlistId, indexValue, direction] = button.dataset.moveSong.split(":");
      const index = Number(indexValue);
      const setlist = setlists.find((item) => item.id === setlistId);
      const target = direction === "up" ? index - 1 : index + 1;
      if (!setlist || target < 0 || target >= setlist.songs.length) return;
      const songs = setlist.songs.slice();
      [songs[index], songs[target]] = [songs[target], songs[index]];
      const next = setlists.map((item) => item.id === setlistId ? { ...item, songs } : item);
      if (saveBandData("setlists", next)) { setlists = next; renderSetlists(); }
    }));
    document.getElementById("setlist-list").querySelectorAll("[data-delete-setlist]").forEach((button) => button.addEventListener("click", () => {
      const next = setlists.filter((setlist) => setlist.id !== button.dataset.deleteSetlist);
      if (saveBandData("setlists", next)) { setlists = next; renderSetlists(); }
    }));
  };
  document.getElementById("setlist-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("setlist-name").value.trim();
    if (!name || !draftSongs.length) {
      if (!draftSongs.length) window.alert("Add at least one song to the running order before saving your setlist.");
      return;
    }
    const next = [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name, songs: draftSongs.slice() }, ...setlists];
    if (saveBandData("setlists", next)) {
      setlists = next;
      draftSongs = [];
      event.target.reset();
      renderDraftSongs();
      renderSetlists();
    }
  });

  let tasks = [];
  let showCompletedTasks = false;
  const taskList = document.getElementById("task-list");
  const renderTasks = () => {
    const openTasks = tasks.filter((task) => !task.done);
    document.getElementById("task-count").textContent = showCompletedTasks ? tasks.length : openTasks.length;
    document.getElementById("overview-tasks").innerHTML = `${openTasks.length} <span>open</span>`;
    document.getElementById("dashboard-tasks").innerHTML = openTasks.length
      ? openTasks.slice(0, 3).map((task) => `<div class="mini-row"><span>✓</span><div class="mini-row-copy"><strong>${escapeHtml(task.title)}</strong><small>${task.owner ? `For ${escapeHtml(task.owner)}` : "Band task"}${task.due ? ` · ${escapeHtml(dateLabel(task.due))}` : ""}</small></div></div>`).join("")
      : `<div class="mini-empty">No open tasks. Enjoy the quiet—or add the next step.</div>`;
    document.getElementById("task-filter-button").textContent = showCompletedTasks ? "Hide completed" : "Show completed";
    const visibleTasks = showCompletedTasks ? tasks : openTasks;
    taskList.innerHTML = visibleTasks.length ? visibleTasks.slice().sort((a, b) => Number(a.done) - Number(b.done) || (a.due || "9999").localeCompare(b.due || "9999")).map((task) => {
      const overdue = task.due && task.due < new Date().toLocaleDateString("en-CA") && !task.done;
      return `<article class="panel task-card ${task.done ? "completed" : ""}"><input type="checkbox" class="task-check" data-toggle-task="${escapeHtml(task.id)}" aria-label="Mark ${escapeHtml(task.title)} complete" ${task.done ? "checked" : ""}><div class="task-copy"><strong>${escapeHtml(task.title)}</strong><small>${task.owner ? `For ${escapeHtml(task.owner)}` : "Band task"}${task.createdAt ? ` · Added ${escapeHtml(dateLabel(task.createdAt))}` : ""}</small></div>${task.due ? `<span class="task-due ${overdue ? "overdue" : ""}">${overdue ? "Overdue · " : ""}${escapeHtml(dateLabel(task.due))}</span>` : ""}<button type="button" class="small-delete" data-delete-task="${escapeHtml(task.id)}" aria-label="Remove ${escapeHtml(task.title)}">×</button></article>`;
    }).join("") : `<div class="empty-card"><span>✓</span><strong>${tasks.length ? "No open tasks" : "Nothing on the board yet"}</strong><p>${tasks.length ? "Show completed tasks to revisit what the band has done." : "Add a task so the next step doesn't get lost in the group chat."}</p></div>`;
    taskList.querySelectorAll("[data-toggle-task]").forEach((input) => input.addEventListener("change", () => {
      const next = tasks.map((task) => task.id === input.dataset.toggleTask ? { ...task, done: input.checked } : task);
      if (saveBandData("tasks", next)) { tasks = next; renderTasks(); }
      else input.checked = !input.checked;
    }));
    taskList.querySelectorAll("[data-delete-task]").forEach((button) => button.addEventListener("click", () => {
      const next = tasks.filter((task) => task.id !== button.dataset.deleteTask);
      if (saveBandData("tasks", next)) { tasks = next; renderTasks(); }
    }));
  };
  document.getElementById("task-filter-button").addEventListener("click", () => { showCompletedTasks = !showCompletedTasks; renderTasks(); });
  document.getElementById("task-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const title = document.getElementById("task-title").value.trim();
    if (!title) return;
    const today = new Date();
    const task = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      owner: document.getElementById("task-owner").value.trim(),
      due: document.getElementById("task-due").value,
      createdAt: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`,
      done: false,
    };
    const next = [task, ...tasks];
    if (saveBandData("tasks", next)) { tasks = next; event.target.reset(); renderTasks(); }
  });
  const loadBandWorkspace = () => {
    messages = getBandData("messages");
    ideas = getBandData("ideas");
    transactions = validTransactions(getBandData("transactions"));
    releases = getBandData("releases").filter((release) => release && typeof release.title === "string" && releaseStageOptions.includes(release.stage));
    setlists = getBandData("setlists").filter((setlist) => setlist && typeof setlist.name === "string" && Array.isArray(setlist.songs));
    tasks = getBandData("tasks").filter((task) => task && typeof task.title === "string");
    renderMessages();
    renderIdeas();
    renderTransactions();
    renderReleases();
    renderSetlists();
    renderTasks();
  };

  let databaseName = "sftk-studio-sftk";
  const openDatabase = () => new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("This browser doesn't support local recording storage."));
      return;
    }
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("takes")) database.createObjectStore("takes", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Couldn't open local recording storage."));
  });
  const getTakes = async () => {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = database.transaction("takes", "readonly").objectStore("takes").getAll();
      request.onsuccess = () => { resolve(request.result); database.close(); };
      request.onerror = () => { reject(request.error || new Error("Couldn't load your recordings.")); database.close(); };
    });
  };
  const storeTake = async (take) => {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction("takes", "readwrite");
      transaction.objectStore("takes").put(take);
      transaction.oncomplete = () => { database.close(); resolve(); };
      transaction.onerror = () => { database.close(); reject(transaction.error || new Error("Couldn't save this recording.")); };
      transaction.onabort = () => { database.close(); reject(transaction.error || new Error("Saving this recording was cancelled.")); };
    });
  };
  let takeUrls = [];
  const renderTakes = async () => {
    const list = document.getElementById("recordings-list");
    takeUrls.forEach((url) => URL.revokeObjectURL(url));
    takeUrls = [];
    try {
      const takes = (await getTakes()).sort((a, b) => b.createdAt - a.createdAt);
      document.getElementById("record-count").textContent = takes.length;
      document.getElementById("overview-takes").innerHTML = `${takes.length} <span>${takes.length === 1 ? "take" : "takes"}</span>`;
      list.innerHTML = takes.length ? takes.map((take) => {
        const url = URL.createObjectURL(take.blob);
        takeUrls.push(url);
        const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(take.createdAt));
        return `<article class="panel recording-card"><span class="take-icon">♫</span><div class="take-details"><strong>${escapeHtml(take.name)}</strong><small>${escapeHtml(date)} · ${escapeHtml(take.duration)}</small></div><audio controls preload="metadata" src="${url}"></audio><a class="download-link" href="${url}" download="${escapeHtml(take.filename)}">Download</a></article>`;
      }).join("") : `<div class="empty-card"><span>♫</span><strong>No takes just yet</strong><p>Hit record when inspiration strikes. Your saved takes will show up here.</p></div>`;
    } catch (error) {
      console.error("Could not load studio recordings.", error);
      list.innerHTML = `<div class="empty-card"><span>!</span><strong>Couldn't load recordings</strong><p>${escapeHtml(error.message)}</p></div>`;
    }
  };

  const recordButton = document.getElementById("record-button");
  const stopButton = document.getElementById("stop-button");
  const recordRing = document.getElementById("record-ring");
  const recordError = document.getElementById("record-error");
  let recorder = null;
  let mediaStream = null;
  let chunks = [];
  let startedAt = 0;
  let timerInterval = null;
  const formatDuration = (milliseconds) => {
    const seconds = Math.floor(milliseconds / 1000);
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  };
  const setRecordError = (text) => {
    recordError.textContent = text;
    recordError.hidden = !text;
  };
  recordButton.addEventListener("click", async () => {
    setRecordError("");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      setRecordError("Audio recording isn't available in this browser. Try a current version of Chrome, Edge, or Firefox.");
      return;
    }
    recordButton.disabled = true;
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const options = {};
      if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) options.mimeType = "audio/webm;codecs=opus";
      else if (MediaRecorder.isTypeSupported("audio/mp4")) options.mimeType = "audio/mp4";
      recorder = new MediaRecorder(mediaStream, options);
      chunks = [];
      recorder.addEventListener("dataavailable", (event) => { if (event.data.size) chunks.push(event.data); });
      recorder.addEventListener("error", (event) => setRecordError(event.error ? event.error.message : "Something went wrong while recording."));
      recorder.addEventListener("stop", async () => {
        clearInterval(timerInterval);
        const duration = formatDuration(Date.now() - startedAt);
        const mimeType = recorder.mimeType || chunks[0]?.type || "audio/webm";
        const extension = mimeType.includes("mp4") ? "m4a" : "webm";
        const dateStamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
        const take = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          blob: new Blob(chunks, { type: mimeType }),
          name: `Band idea ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
          filename: `simple-for-the-king-${dateStamp}.${extension}`,
          duration,
          createdAt: Date.now(),
        };
        try {
          await storeTake(take);
          setRecordError("");
          await renderTakes();
          document.getElementById("recording-status").textContent = "Take saved on this device";
        } catch (error) {
          console.error("Could not save studio take.", error);
          setRecordError(`${error.message} Your take couldn't be kept; try downloading another recording after checking browser storage.`);
          const url = URL.createObjectURL(take.blob);
          takeUrls.push(url);
          const link = document.createElement("a");
          link.href = url;
          link.download = take.filename;
          link.textContent = "Download this unsaved take";
          link.className = "download-link";
          link.style.marginTop = "9px";
          recordError.append(" ", link);
        } finally {
          if (mediaStream) mediaStream.getTracks().forEach((track) => track.stop());
          mediaStream = null;
          recordButton.disabled = false;
          stopButton.disabled = true;
          recordRing.classList.remove("recording");
          document.querySelector(".record-wave").classList.remove("animating");
        }
      }, { once: true });
      recorder.start();
      startedAt = Date.now();
      recordButton.disabled = true;
      stopButton.disabled = false;
      recordRing.classList.add("recording");
      document.querySelector(".record-wave").classList.add("animating");
      document.getElementById("recording-status").textContent = "Recording your idea…";
      const updateTimer = () => { document.getElementById("record-timer").textContent = formatDuration(Date.now() - startedAt); };
      updateTimer();
      timerInterval = window.setInterval(updateTimer, 250);
    } catch (error) {
      console.error("Could not start audio recording.", error);
      if (mediaStream) mediaStream.getTracks().forEach((track) => track.stop());
      mediaStream = null;
      recordButton.disabled = false;
      setRecordError(error.name === "NotAllowedError" || error.name === "PermissionDeniedError"
        ? "Microphone access was blocked. Allow microphone access in your browser settings, then try again."
        : error.name === "NotFoundError"
          ? "No microphone was found. Connect a microphone and try again."
          : `Couldn't start recording: ${error.message}`);
    }
  });
  stopButton.addEventListener("click", () => {
    if (recorder && recorder.state !== "inactive") {
      document.getElementById("recording-status").textContent = "Saving your take…";
      recorder.stop();
    }
  });
  if (activeProfile) {
    updateProfile();
    loadBandWorkspace();
  } else {
    openAccountPicker();
  }
  databaseName = activeBand.id === "sftk" ? "sftk-studio" : "sftk-studio-sister";
  renderTakes();
})();
