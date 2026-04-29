const $ = (selector) => document.querySelector(selector);

const state = {
  fields: [
    { name: "💜 Destaque", value: "Mensagem premium enviada pelo painel Black Webhook.", inline: false },
    { name: "🔗 Ação", value: "Clique no botão abaixo para acessar.", inline: true }
  ],
  buttons: [
    { emoji: "🚗", label: "Acessar Site", url: "https://www.blackcarsfivem.com" }
  ]
};

const inputs = {
  webhookUrl: $("#webhookUrl"),
  username: $("#username"),
  avatarUrl: $("#avatarUrl"),
  content: $("#content"),
  allowMentions: $("#allowMentions"),
  includeEmbed: $("#includeEmbed"),
  includeButtons: $("#includeButtons"),
  embedTitle: $("#embedTitle"),
  embedColor: $("#embedColor"),
  embedDescription: $("#embedDescription"),
  embedImage: $("#embedImage"),
  embedThumbnail: $("#embedThumbnail"),
  embedFooter: $("#embedFooter")
};

function isValidUrl(value) {
  if (!value || !value.trim()) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isDiscordWebhook(value) {
  return /^https:\/\/(discord|discordapp)\.com\/api\/webhooks\//i.test((value || "").trim());
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function markdownLite(value) {
  return escapeHtml(value)
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>");
}

function hexToDecimal(hex) {
  const clean = String(hex || "#8b5cf6").replace("#", "");
  return parseInt(clean || "8b5cf6", 16);
}

function normalizeWebhookUrl(url, withComponents) {
  const clean = url.trim();
  if (!withComponents) return clean;
  return clean + (clean.includes("?") ? "&" : "?") + "with_components=true";
}

function getAvatarFallback() {
  const name = (inputs.username.value || "Black Cars").trim();
  const parts = name.split(/\s+/).filter(Boolean).slice(0, 2);
  return (parts.map((part) => part[0]).join("") || "BC").toUpperCase();
}

function validFields() {
  return state.fields
    .filter((field) => field.name.trim() && field.value.trim())
    .slice(0, 25)
    .map((field) => ({
      name: field.name.trim().slice(0, 256),
      value: field.value.trim().slice(0, 1024),
      inline: Boolean(field.inline)
    }));
}

function validButtons() {
  return state.buttons
    .filter((button) => button.label.trim() && isValidUrl(button.url))
    .slice(0, 25)
    .map((button) => ({
      emoji: button.emoji.trim(),
      label: button.label.trim().slice(0, 80),
      url: button.url.trim()
    }));
}

function buildButtonRows() {
  const buttons = validButtons();
  const rows = [];
  for (let i = 0; i < buttons.length; i += 5) {
    rows.push(buttons.slice(i, i + 5));
  }

  return rows.slice(0, 5).map((row) => ({
    type: 1,
    components: row.map((button) => ({
      type: 2,
      style: 5,
      label: button.label,
      url: button.url,
      ...(button.emoji ? { emoji: { name: button.emoji.slice(0, 32) } } : {})
    }))
  }));
}

function buildPayload() {
  const payload = {};

  if (inputs.username.value.trim()) payload.username = inputs.username.value.trim().slice(0, 80);
  if (isValidUrl(inputs.avatarUrl.value)) payload.avatar_url = inputs.avatarUrl.value.trim();

  if (inputs.content.value.trim()) {
    payload.content = inputs.content.value.trim().slice(0, 2000);
  }

  if (inputs.includeEmbed.checked) {
    const embed = {
      title: inputs.embedTitle.value.trim().slice(0, 256) || undefined,
      description: inputs.embedDescription.value.trim().slice(0, 4096) || undefined,
      color: hexToDecimal(inputs.embedColor.value),
      fields: validFields().length ? validFields() : undefined,
      image: isValidUrl(inputs.embedImage.value) ? { url: inputs.embedImage.value.trim() } : undefined,
      thumbnail: isValidUrl(inputs.embedThumbnail.value) ? { url: inputs.embedThumbnail.value.trim() } : undefined,
      footer: inputs.embedFooter.value.trim() ? { text: inputs.embedFooter.value.trim().slice(0, 2048) } : undefined
    };

    Object.keys(embed).forEach((key) => embed[key] === undefined && delete embed[key]);
    payload.embeds = [embed];
  }

  if (inputs.includeButtons.checked) {
    const rows = buildButtonRows();
    if (rows.length) payload.components = rows;
  }

  if (!inputs.allowMentions.checked) {
    payload.allowed_mentions = { parse: [] };
  }

  return payload;
}

function renderFields() {
  const list = $("#fieldsList");
  list.innerHTML = "";

  state.fields.forEach((field, index) => {
    const row = document.createElement("div");
    row.className = "dynamic-row field-row";
    row.innerHTML = `
      <div class="field">
        <label>Nome</label>
        <input data-field-index="${index}" data-key="name" type="text" value="${escapeHtml(field.name)}" />
      </div>
      <div class="field">
        <label>Valor</label>
        <input data-field-index="${index}" data-key="value" type="text" value="${escapeHtml(field.value)}" />
      </div>
      <label class="inline-mini">
        <input data-field-index="${index}" data-key="inline" type="checkbox" ${field.inline ? "checked" : ""} />
        Lado a lado
      </label>
      <button class="btn delete-btn" data-remove-field="${index}" type="button">🗑️</button>
    `;
    list.appendChild(row);
  });

  list.querySelectorAll("[data-field-index]").forEach((element) => {
    element.addEventListener("input", (event) => {
      const index = Number(event.target.dataset.fieldIndex);
      const key = event.target.dataset.key;
      state.fields[index][key] = key === "inline" ? event.target.checked : event.target.value;
      updateAll(false);
    });
  });

  list.querySelectorAll("[data-remove-field]").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.removeField);
      state.fields.splice(index, 1);
      updateAll();
    });
  });
}

function renderButtons() {
  const list = $("#buttonsList");
  list.innerHTML = "";

  state.buttons.forEach((button, index) => {
    const row = document.createElement("div");
    row.className = "dynamic-row";
    row.innerHTML = `
      <div class="field">
        <label>Emoji</label>
        <input data-button-index="${index}" data-key="emoji" type="text" value="${escapeHtml(button.emoji)}" />
      </div>
      <div class="field">
        <label>Texto</label>
        <input data-button-index="${index}" data-key="label" type="text" value="${escapeHtml(button.label)}" />
      </div>
      <div class="field">
        <label>Link</label>
        <input data-button-index="${index}" data-key="url" type="url" value="${escapeHtml(button.url)}" />
      </div>
      <button class="btn delete-btn" data-remove-button="${index}" type="button">🗑️</button>
    `;
    list.appendChild(row);
  });

  list.querySelectorAll("[data-button-index]").forEach((element) => {
    element.addEventListener("input", (event) => {
      const index = Number(event.target.dataset.buttonIndex);
      const key = event.target.dataset.key;
      state.buttons[index][key] = event.target.value;
      updateAll(false);
    });
  });

  list.querySelectorAll("[data-remove-button]").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.removeButton);
      state.buttons.splice(index, 1);
      updateAll();
    });
  });
}

function renderPreview() {
  const avatarValue = inputs.avatarUrl.value.trim();

  $("#previewUsername").textContent = inputs.username.value.trim() || "Black Cars";
  $("#previewContent").innerHTML = inputs.content.value.trim()
    ? markdownLite(inputs.content.value.trim())
    : "";

  if (isValidUrl(avatarValue)) {
    $("#previewAvatar").innerHTML = `<img src="${escapeHtml(avatarValue)}" alt="avatar">`;
  } else {
    $("#previewAvatar").textContent = getAvatarFallback();
  }

  const embedBox = $("#previewEmbed");
  if (inputs.includeEmbed.checked) {
    embedBox.style.display = "block";
    embedBox.style.borderLeftColor = inputs.embedColor.value || "#8b5cf6";

    $("#previewEmbedTitle").textContent = inputs.embedTitle.value.trim() || "";
    $("#previewEmbedDesc").innerHTML = inputs.embedDescription.value.trim()
      ? markdownLite(inputs.embedDescription.value.trim())
      : "";

    const thumb = $("#previewThumb");
    if (isValidUrl(inputs.embedThumbnail.value)) {
      thumb.style.display = "block";
      thumb.src = inputs.embedThumbnail.value.trim();
    } else {
      thumb.style.display = "none";
      thumb.removeAttribute("src");
    }

    const image = $("#previewImage");
    if (isValidUrl(inputs.embedImage.value)) {
      image.style.display = "block";
      image.src = inputs.embedImage.value.trim();
    } else {
      image.style.display = "none";
      image.removeAttribute("src");
    }

    $("#previewFooter").textContent = inputs.embedFooter.value.trim() || "";

    const fieldsBox = $("#previewFields");
    fieldsBox.innerHTML = "";
    state.fields
      .filter((field) => field.name.trim() || field.value.trim())
      .slice(0, 25)
      .forEach((field) => {
        const div = document.createElement("div");
        div.className = "preview-field" + (field.inline ? "" : " full");
        div.innerHTML = `
          <strong>${escapeHtml(field.name || "Campo")}</strong>
          <span>${markdownLite(field.value || "Valor")}</span>
        `;
        fieldsBox.appendChild(div);
      });
  } else {
    embedBox.style.display = "none";
  }

  const buttonsBox = $("#previewButtons");
  buttonsBox.innerHTML = "";

  if (inputs.includeButtons.checked) {
    validButtons().forEach((button) => {
      const a = document.createElement("a");
      a.className = "preview-button";
      a.href = button.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.innerHTML = `${escapeHtml(button.emoji || "🔗")} ${escapeHtml(button.label)}`;
      buttonsBox.appendChild(a);
    });
  }
}

function renderJson() {
  $("#jsonOutput").textContent = JSON.stringify(buildPayload(), null, 2);
}

function updateAll(rerenderLists = true) {
  if (rerenderLists) {
    renderFields();
    renderButtons();
  }
  renderPreview();
  renderJson();
}

function showStatus(type, message) {
  const status = $("#status");
  status.className = `status ${type}`;
  status.textContent = message;
  status.classList.remove("hidden");
}

function hideStatus() {
  $("#status").className = "status hidden";
  $("#status").textContent = "";
}

async function sendWebhook() {
  hideStatus();

  if (!isDiscordWebhook(inputs.webhookUrl.value)) {
    showStatus("error", "Cole uma URL válida de webhook do Discord.");
    return;
  }

  const payload = buildPayload();
  if (!payload.content && (!payload.embeds || !payload.embeds.length)) {
    showStatus("error", "Adicione uma mensagem ou um embed antes de enviar.");
    return;
  }

  const btn = $("#sendWebhook");
  btn.disabled = true;
  btn.textContent = "Enviando...";

  try {
    const url = normalizeWebhookUrl(inputs.webhookUrl.value, Boolean(payload.components?.length));
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (response.ok) {
      showStatus("success", "Mensagem enviada com sucesso no Discord.");
    } else {
      const text = await response.text();
      if (response.status === 429) {
        showStatus("error", "Rate limit detectado. Aguarde alguns segundos antes de enviar novamente.");
      } else {
        showStatus("error", `Erro ${response.status}: ${text || "não foi possível enviar."}`);
      }
    }
  } catch (error) {
    showStatus(
      "error",
      "Falha ao enviar pelo navegador. Se isso acontecer no GitHub Pages, use um backend/proxy para proteger o webhook e evitar bloqueios de CORS."
    );
  } finally {
    btn.disabled = false;
    btn.textContent = "Enviar no Discord";
  }
}

async function copyJson() {
  await navigator.clipboard.writeText(JSON.stringify(buildPayload(), null, 2));
  showStatus("success", "JSON copiado para a área de transferência.");
}

function saveTemplate() {
  const data = {
    username: inputs.username.value,
    avatarUrl: inputs.avatarUrl.value,
    content: inputs.content.value,
    allowMentions: inputs.allowMentions.checked,
    includeEmbed: inputs.includeEmbed.checked,
    includeButtons: inputs.includeButtons.checked,
    embedTitle: inputs.embedTitle.value,
    embedColor: inputs.embedColor.value,
    embedDescription: inputs.embedDescription.value,
    embedImage: inputs.embedImage.value,
    embedThumbnail: inputs.embedThumbnail.value,
    embedFooter: inputs.embedFooter.value,
    fields: state.fields,
    buttons: state.buttons
  };

  localStorage.setItem("blackWebhookTemplate", JSON.stringify(data));
  showStatus("success", "Template salvo neste navegador. A URL do webhook não foi salva por segurança.");
}

function loadTemplate() {
  const saved = localStorage.getItem("blackWebhookTemplate");
  if (!saved) {
    showStatus("error", "Nenhum template salvo neste navegador. O modelo inicial foi mantido.");
    return;
  }

  const data = JSON.parse(saved);
  Object.entries(data).forEach(([key, value]) => {
    if (key in inputs && inputs[key].type === "checkbox") inputs[key].checked = Boolean(value);
    else if (key in inputs) inputs[key].value = value ?? "";
  });

  state.fields = Array.isArray(data.fields) ? data.fields : state.fields;
  state.buttons = Array.isArray(data.buttons) ? data.buttons : state.buttons;

  updateAll();
  showStatus("success", "Template carregado com sucesso.");
}

function clearAll() {
  inputs.webhookUrl.value = "";
  inputs.username.value = "Black Cars";
  inputs.avatarUrl.value = "";
  inputs.content.value = "";
  inputs.allowMentions.checked = false;
  inputs.includeEmbed.checked = true;
  inputs.includeButtons.checked = true;
  inputs.embedTitle.value = "";
  inputs.embedColor.value = "#8b5cf6";
  inputs.embedDescription.value = "";
  inputs.embedImage.value = "";
  inputs.embedThumbnail.value = "";
  inputs.embedFooter.value = "By Black Cars";
  state.fields = [];
  state.buttons = [];
  updateAll();
  hideStatus();
}

function loadDemo() {
  inputs.username.value = "Black Cars";
  inputs.content.value = "🚀 **LANÇAMENTO OFICIAL — BLACK CARS**\nMensagem criada pelo painel Black Webhook Builder.";
  inputs.includeEmbed.checked = true;
  inputs.includeButtons.checked = true;
  inputs.embedTitle.value = "💜 Sistema Premium para Discord";
  inputs.embedDescription.value = "Envie anúncios, promoções, atualizações e mensagens organizadas com botões de link.";
  inputs.embedColor.value = "#8b5cf6";
  inputs.embedFooter.value = "By Black Cars";
  state.fields = [
    { name: "🔥 Funções", value: "Embed, campos, botões, links e prévia em tempo real.", inline: false },
    { name: "⚙️ Uso", value: "Cole o webhook, monte a mensagem e envie.", inline: true },
    { name: "🛡️ Segurança", value: "Menções bloqueadas por padrão.", inline: true }
  ];
  state.buttons = [
    { emoji: "🚗", label: "Site Black Cars", url: "https://www.blackcarsfivem.com" },
    { emoji: "💬", label: "Entrar no Discord", url: "https://discord.gg/" }
  ];
  updateAll();
  showStatus("success", "Modelo Black Cars carregado.");
}

Object.values(inputs).forEach((input) => {
  input.addEventListener("input", () => updateAll(false));
  input.addEventListener("change", () => updateAll(false));
});

$("#addField").addEventListener("click", () => {
  if (state.fields.length >= 25) {
    showStatus("error", "O Discord permite até 25 campos por embed.");
    return;
  }
  state.fields.push({ name: "Novo campo", value: "Descrição do campo", inline: false });
  updateAll();
});

$("#addButton").addEventListener("click", () => {
  if (state.buttons.length >= 25) {
    showStatus("error", "Limite configurado: até 25 botões, organizados em linhas de 5.");
    return;
  }
  state.buttons.push({ emoji: "🔗", label: "Novo Botão", url: "https://" });
  updateAll();
});

$("#sendWebhook").addEventListener("click", sendWebhook);
$("#copyJson").addEventListener("click", copyJson);
$("#btnSaveTemplate").addEventListener("click", saveTemplate);
$("#btnLoadDemo").addEventListener("click", loadDemo);
$("#btnClear").addEventListener("click", clearAll);

updateAll();
