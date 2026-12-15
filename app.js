(() => {
  const keys = {
    messages: "sftk.messages",
    ideas: "sftk.ideas",
    transactions: "sftk.transactions",
  };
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
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
  const money = (amount) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
  const dateLabel = (value) => {
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
  };
  const views = ["dashboard", "messages", "studio", "merch", "money"];
  const titles = { dashboard: "Overview", messages: "Band chat", studio: "Studio", merch: "Merch ideas", money: "Band money" };
  const showView = (name) => {
    if (!views.includes(name)) return;
    document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.id === `${name}-view`));
    document.querySelectorAll(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.view === name));
    document.getElementById("current-crumb").textContent = titles[name];
    if (name === "studio") renderTakes();
  };
  document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => showView(button.dataset.view)));
  document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => showView(button.dataset.go)));

  let messages = readList(keys.messages);
  const messageList = document.getElementById("message-list");
  const renderMessages = () => {
    document.getElementById("message-count").textContent = messages.length ? `${messages.length} ${messages.length === 1 ? "message" : "messages"} · saved on this device` : "Your band's private message board";
    messageList.innerHTML = messages.length ? messages.map((message) => `
      <article class="message-item">
        <div class="message-meta"><span>Band member</span><time>${escapeHtml(message.time)}</time></div>
        <div class="message-bubble">${escapeHtml(message.text)}</div>
      </article>`).join("") : `<div class="messages-empty"><span>◌</span><strong>It's quiet in here. For now.</strong><p>Start a thread with a lyric, an idea, or anything the band should remember.</p></div>`;
    messageList.scrollTop = messageList.scrollHeight;
  };
  document.getElementById("message-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = document.getElementById("message-input");
    const text = input.value.trim();
    if (!text) return;
    messages.push({ text, time: new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date()) });
    if (saveList(keys.messages, messages)) {
      input.value = "";
      renderMessages();
    } else {
      messages.pop();
    }
  });
  renderMessages();

  let ideas = readList(keys.ideas);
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
      if (saveList(keys.ideas, next)) { ideas = next; renderIdeas(); }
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
    if (saveList(keys.ideas, next)) {
      ideas = next;
      renderIdeas();
      document.getElementById("idea-result").hidden = true;
      pendingIdea = null;
    }
  });
  renderIdeas();

  let transactions = readList(keys.transactions).filter((entry) => (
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
      if (saveList(keys.transactions, next)) { transactions = next; renderTransactions(); }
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
    if (saveList(keys.transactions, next)) {
      transactions = next;
      event.target.reset();
      transactionDate.value = new Date().toLocaleDateString("en-CA");
      renderTransactions();
    }
  });
  renderTransactions();

  const databaseName = "sftk-studio";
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
  renderTakes();
})();
