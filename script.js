// ========== INIT ==========
document.addEventListener("DOMContentLoaded", () => {
  showTab("latex");
  showNotification("MathTex et Calculatrice sont prêts!", "success");
});

const mathField = document.getElementById("mathZone");
const latexOutput = document.getElementById("latexOutput");
const spinner = document.getElementById("loadingSpinner");
const fileInput = document.getElementById("fileInput");
const fileUploadArea = document.getElementById("fileUploadArea");
const progressContainer = document.getElementById("progressContainer");
const fileList = document.getElementById("fileList");
const calcMathField = document.getElementById("calcMathField");

let reversed = false;
let currentImageFile = null;
let extractedTextContent = "";
let ocrResultsText = "";
let calcResultsHistory = "";

// ========== MathLive Bind ==========
mathField.addEventListener("input", () => {
  if (!reversed) {
    latexOutput.value = mathField.getValue();
    latexOutput.style.height = "auto";
    latexOutput.style.height = latexOutput.scrollHeight + "px";
  }
  showSpinner();
});

latexOutput.addEventListener("input", () => {
  if (reversed) mathField.setValue(latexOutput.value);
  showSpinner();
});

mathField.addEventListener("keypress", function (e) {
  if (e.key === "Enter") {
    mathField.insert("\\");
    e.preventDefault();
  }
});

calcMathField.addEventListener("keypress", function (e) {
  if (e.key === "Enter") {
    performCalculation();
    e.preventDefault();
  }
});

// ========== Spinner ==========
function showSpinner() {
  spinner.style.display = "block";
  clearTimeout(showSpinner.timeout);
  showSpinner.timeout = setTimeout(() => {
    spinner.style.display = "none";
  }, 800);
}

function showCalcSpinner() {
  const calcSpinner = document.getElementById("calcLoadingSpinner");
  if (calcSpinner) {
    calcSpinner.style.display = "block";
    clearTimeout(showCalcSpinner.timeout);
    showCalcSpinner.timeout = setTimeout(() => {
      calcSpinner.style.display = "none";
    }, 500);
  }
}

// ========== Tabs ==========
function showTab(tabName) {
  document
    .querySelectorAll(".tab-panel")
    .forEach((panel) => (panel.style.display = "none"));
  document
    .querySelectorAll(".tab-button")
    .forEach((btn) => btn.classList.remove("active"));
  document.getElementById(tabName + "Tab").style.display = "block";

  document.querySelectorAll(".tab-button").forEach((btn) => {
    if (btn.textContent.toLowerCase().includes(tabName.toLowerCase())) {
      btn.classList.add("active");
    }
  });
}

// ========== Calculator ==========
function clearCalculator() {
  calcMathField.setValue("");
  calcResultsHistory = "";
  document.getElementById(
    "calculatorResults"
  ).value = `Entrez une expression mathématique et appuyez sur Entrée ou cliquez sur "Calculer".`;
}

function performCalculation() {
  try {
    let expression = calcMathField.getValue();
    if (!expression || expression.trim() === "") {
      showNotification("Veuillez entrer une expression mathématique", "Erreur");
      return;
    }

    let jsExpression = expression
      .replace(/π/g, "Math.PI")
      .replace(/\pi/g, "Math.PI")
      .replace(/\e/g, "Math.E")
      .replace(/\sin\?/g, "Math.sin(")
      .replace(/sin\?/g, "Math.sin(")
      .replace(/\cos\?/g, "Math.cos(")
      .replace(/cos\?/g, "Math.cos(")
      .replace(/\tan\?/g, "Math.tan(")
      .replace(/tan\?/g, "Math.tan(")
      .replace(/\log\?/g, "Math.log10(")
      .replace(/log\?/g, "Math.log10(")
      .replace(/\ln\?/g, "Math.log(")
      .replace(/ln\?/g, "Math.log(")
      .replace(/\sqrt\{([^}]+)\}/g, "Math.sqrt($1)")
      .replace(/√\(([^)]+)\)/g, "Math.sqrt($1)")
      .replace(/sqrt\?/g, "Math.sqrt(")
      .replace(/\^/g, "**")
      .replace(/e\*\*/g, "Math.E**");

    let open = (jsExpression.match(/\(/g) || []).length;
    let close = (jsExpression.match(/\)/g) || []).length;
    if (open > close) jsExpression += ")".repeat(open - close);

    showCalcSpinner();
    let result = eval(jsExpression);

    if (isNaN(result)) throw new Error("Résultat non numérique");

    let formattedResult =
      typeof result === "number"
        ? result % 1 === 0
          ? result.toString()
          : parseFloat(result.toFixed(10)).toString()
        : result.toString();

    const timestamp = new Date().toLocaleTimeString();
    const log = `[${timestamp}] ${expression} = ${formattedResult}
`;

    calcResultsHistory = log + calcResultsHistory;
    document.getElementById("calculatorResults").value = calcResultsHistory;
    showNotification(`Résultat: ${formattedResult}`, "success");
  } catch (error) {
    const timestamp = new Date().toLocaleTimeString();
    const errorLog = `[${timestamp}] ${calcMathField.getValue()} → Erreur: Expression invalide
`;
    calcResultsHistory = errorLog + calcResultsHistory;
    document.getElementById("calculatorResults").value = calcResultsHistory;
    showNotification("Expression mathématique invalide", "error");
  }
}

function copyCalculatorResults() {
  const res = document.getElementById("calculatorResults").value;
  if (res.trim() !== "") {
    navigator.clipboard
      .writeText(res)
      .then(() => showNotification("Résultats copiés!", "success"))
      .catch(() => showNotification("Erreur de copie", "error"));
  }
}

function sendCalcToLatex() {
  const currentExpression = calcMathField.getValue();
  if (currentExpression) {
    mathField.setValue(currentExpression);
    latexOutput.value = currentExpression;
    showTab("latex");
    showNotification("Expression envoyée vers LaTeX Editor", "success");
  } else {
    showNotification("Aucune expression à envoyer", "error");
  }
}

// ========== Utils ==========
function showNotification(msg, type = "success") {
  const notification = document.createElement("div");
  notification.style.cssText = `
    position: fixed; top: 100px; right: 20px; padding: 1rem 1.5rem;
    background: ${type === "error" ? "#dc3545" : "#28a745"};
    color: white; border-radius: 10px; z-index: 10000; font-weight: bold;
    box-shadow: 0 4px 15px rgba(0,0,0,0.2); animation: fadeIn 0.3s ease-out;
  `;
  notification.textContent = msg;
  document.body.appendChild(notification);
  setTimeout(() => notification.remove(), 3000);
}

// ========== FILE PROCESSING ==========
fileInput.addEventListener("change", handleFileSelect);
fileUploadArea.addEventListener("dragover", (e) => {
  e.preventDefault();
  fileUploadArea.classList.add("dragover");
});
fileUploadArea.addEventListener("dragleave", () => {
  fileUploadArea.classList.remove("dragover");
});
fileUploadArea.addEventListener("drop", (e) => {
  e.preventDefault();
  fileUploadArea.classList.remove("dragover");
  handleFileSelect({ target: { files: e.dataTransfer.files } });
});

function handleFileSelect(event) {
  const files = event.target.files;
  fileList.innerHTML = "";

  if (!files.length) return;

  for (const file of files) {
    const li = document.createElement("li");
    li.textContent = file.name;
    fileList.appendChild(li);

    const reader = new FileReader();
    reader.onload = () => {
      const content = reader.result;
      if (file.name.endsWith(".txt") || file.name.endsWith(".tex")) {
        latexOutput.value = content;
        mathField.setValue(content);
        showNotification("Fichier texte chargé", "success");
      } else {
        showNotification("Format non supporté: " + file.name, "error");
      }
    };
    reader.readAsText(file);
  }
}

// ========== EXPORT ==========
function exportToTXT() {
  const text = latexOutput.value.trim();
  if (text === "") {
    showNotification("Aucun contenu à exporter", "error");
    return;
  }

  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "mathtex_output.txt";
  a.click();
  URL.revokeObjectURL(url);
  showNotification("Export .txt effectué", "success");
}

function exportToTeX() {
  const text = latexOutput.value.trim();
  if (text === "") {
    showNotification("Aucun contenu à exporter", "error");
    return;
  }

  const texContent = ``;

  const blob = new Blob([texContent], { type: "application/x-tex" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "mathtex_document.tex";
  a.click();
  URL.revokeObjectURL(url);
  showNotification("Export .tex effectué", "success");
}

// ========== OCR ==========
async function performOCR(imageFile) {
  if (!imageFile) {
    showNotification("Aucune image sélectionnée", "error");
    return;
  }

  showNotification("OCR en cours...", "success");

  try {
    const { createWorker } = Tesseract;
    const worker = await createWorker("fra+eng");

    const { data } = await worker.recognize(imageFile);
    extractedTextContent = data.text;
    latexOutput.value = extractedTextContent;
    mathField.setValue(extractedTextContent);
    await worker.terminate();

    showNotification("Texte extrait par OCR", "success");
  } catch (err) {
    console.error(err);
    showNotification("Erreur pendant l'OCR", "error");
  }
}

document
  .getElementById("ocrImageInput")
  ?.addEventListener("change", function (e) {
    const file = e.target.files[0];
    if (file) {
      currentImageFile = file;
      performOCR(file);
    }
  });


  function previewTeXExport() {
  const content = latexOutput.value.trim();
  if (content === "") return showNotification("Aucun contenu", "error");

  const tex = `\\documentclass{article}
\\usepackage{amsmath}
\\begin{document}
\\[
${content}
\\]
\\end{document}`;

  document.getElementById("exportPreview").value = tex; // textarea ao amin'ny index.html
  showNotification("Aperçu du .tex généré", "success");
}
