document.addEventListener("DOMContentLoaded", () => {
  const imgInput = document.getElementById("imgInput");
  const previewWrap = document.getElementById("previewWrap");
  const previewImg = document.getElementById("previewImg");
  const guessList = document.getElementById("guessList");
  const historyDiv = document.getElementById("history");
  const analysisDescription = document.getElementById("analysisDescription");
  const quickList = document.getElementById("quickList");

  // ---------------- INITIAL STATE ----------------
  function setInitialState() {
    if (analysisDescription) {
      analysisDescription.textContent = "Upload an image to analyze for diseases";
    }
    if (guessList) {
      guessList.innerHTML = `
        <div class="empty-state">
          <p>No image analyzed yet</p>
          <p style="font-size: 0.9em; margin-top: 10px;">Upload a chicken photo to get disease analysis</p>
        </div>
      `;
    }
  }
  setInitialState();

  // ---------------- IMAGE UPLOAD HANDLER ----------------
  if (imgInput) {
    imgInput.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async (evt) => {
        // Show preview
        previewImg.src = evt.target.result;
        previewWrap.classList.remove("hidden");

        // Add to history
        const imgHistory = document.createElement("img");
        imgHistory.src = evt.target.result;
        historyDiv.appendChild(imgHistory);

        // Show loading message
        if (analysisDescription) {
          analysisDescription.textContent = "Analyzing image...";
        }
        guessList.innerHTML = `<div class="loading"></div>`;

        // Force browser to render loading before fetch
        await new Promise((resolve) => requestAnimationFrame(resolve));

        try {
          const result = await analyzeWithML(file);

          // Update description based on model
          if (analysisDescription) {
            analysisDescription.textContent = result.model_used
              ? "AI analysis complete using trained model"
              : "Analysis complete using intelligent image processing";
          }

          displayMLResult(result);
        } catch (error) {
          console.error("Analysis error:", error);
          if (analysisDescription) {
            analysisDescription.textContent = "Analysis failed. Please try again.";
          }

          guessList.innerHTML = `
            <div class="guess">
              <h4>Analysis Failed</h4>
              <p>Please upload a clear image and try again.</p>
            </div>
          `;
        }
      };
      reader.readAsDataURL(file);
    });
  }

  // ---------------- QUICK REMEDIES LIST ----------------
  if (quickList) {
    const DISEASES = [
      { name: "Coccidiosis", short: "Bloody/loose droppings, weakness, weight loss." },
      { name: "Newcastle Disease", short: "Respiratory distress, twisted neck, greenish diarrhea." },
      { name: "Salmonella", short: "Diarrhea, dehydration, chick mortality." },
      { name: "Healthy", short: "Normal behavior, good appetite, regular droppings." }
    ];

    DISEASES.forEach(d => {
      const li = document.createElement("li");
      li.innerHTML = `<b>${d.name}</b> – ${d.short}`;
      quickList.appendChild(li);
    });
  }

  // ---------------- ML ANALYSIS FUNCTION ----------------
  async function analyzeWithML(imageFile) {
    const formData = new FormData();
    formData.append("image", imageFile);

    const response = await fetch("http://127.0.0.1:5000/api/predict", {
      method: "POST",
      body: formData
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || "Network response was not ok");
    }

    const result = await response.json();
    if (result.error) throw new Error(result.error);

    return result;
  }

  // ---------------- DISPLAY ML RESULT ----------------
  function displayMLResult(result) {
    const confidencePercent = (result.confidence * 100).toFixed(1);

    let statusClass = "status-complete";
    let statusText = "🔧 Analysis Complete";

    if (result.model_used) {
      statusClass = "status-real";
      statusText = "✅ Real ML Analysis";
    } else if (result.analysis === "intelligent_fallback") {
      statusClass = "status-fallback";
      statusText = "🔍 Intelligent Image Analysis";
    }

    guessList.innerHTML = `
      <div class="guess">
        <h4>${result.disease}</h4>
        <p><strong>Confidence:</strong> ${confidencePercent}%</p>
        <p class="${statusClass}">${statusText}</p>
        <div class="remedies">
          <strong>Recommended Actions:</strong>
          <ul>
            ${result.remedies.map(rem => `<li>${rem}</li>`).join("")}
          </ul>
        </div>
      </div>
    `;
  }

  // ---------------- LOGIN HANDLER ----------------
  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const role = document.getElementById("role").value;
      const userId = document.getElementById("userid").value.trim();
      const password = document.getElementById("password").value.trim();

      if (!userId || !password) {
        alert("Please enter both User ID and Password!");
        return;
      }

      // ✅ Redirect based on role
      if (role === "user") {
        window.location.href = "/user-dashboard";
      } else if (role === "student") {
        window.location.href = "/student-dashboard";
      } else {
        alert("Invalid role selected!");
      }
    });
  }
});
