
// ========================================
// 1. 取得 HTML 網頁元件
// ========================================

const imageInput = document.getElementById("imageInput");
const preview = document.getElementById("preview");
const placeholder = document.getElementById("placeholder");

const scanBtn = document.getElementById("scanBtn");
const clearBtn = document.getElementById("clearBtn");

const riskBox = document.getElementById("riskBox");
const riskLevel = document.getElementById("riskLevel");
const riskScore = document.getElementById("riskScore");

const urlOutput = document.getElementById("urlOutput");
const reasonOutput = document.getElementById("reasonOutput");
const adviceOutput = document.getElementById("adviceOutput");

let imageURL = null;
let taskId = 0;


// ========================================
// 2. 網址安全性分析
// ========================================

function checkURL(url) {

    let score = 0;
    let reasons = [];
    let parsedURL;

    // 檢查網址格式
    try {
        parsedURL = new URL(url);
    } catch (error) {
        return {
            score: null,
            level: "無法判斷",
            reasons: ["並非有效的網址"]
        };
    }

    // 檢查是否為 HTTP 或 HTTPS
    if (
        !["http:", "https:"].includes(parsedURL.protocol)
        || !parsedURL.hostname
    ) {
        return {
            score: null,
            level: "無法判斷",
            reasons: ["並非有效的 HTTP 或 HTTPS 網址"]
        };
    }

    // 規則一：使用 HTTP
    if (parsedURL.protocol === "http:") {
        score += 2;
        reasons.push("使用未加密的 HTTP 通訊協定");
    }

    // 規則二：網址過長
    if (url.length > 75) {
        score += 1;
        reasons.push("網址長度超過 75 個字元");
    }

    // 規則三：使用 IP 位址
    const hostname = parsedURL.hostname;

    const ipv4 = /^\d{1,3}(\.\d{1,3}){3}$/;
    const ipv6 = hostname.startsWith("[")
        && hostname.endsWith("]");

    if (ipv4.test(hostname) || ipv6) {
        score += 2;
        reasons.push("使用 IP 位址作為主機名稱");
    }

    // 規則四：包含需留意的關鍵字
    const keywords = [
        "login",
        "verify",
        "password",
        "account",
        "update",
        "secure"
    ];

    if (keywords.some(word => url.toLowerCase().includes(word))) {
        score += 1;
        reasons.push("網址包含需留意的關鍵字");
    }

    // 規則五：網址包含使用者資訊
    const authority = url.match(/^https?:\/\/([^/?#]*)/i);

    if (
        parsedURL.username ||
        parsedURL.password ||
        (authority && authority[1].includes("@"))
    ) {
        score += 2;
        reasons.push("網址包含使用者資訊");
    }

    // 判斷風險等級
    let level;

    if (score >= 4) {
        level = "高風險";
    } else if (score >= 2) {
        level = "中風險";
    } else {
        level = "低風險";
    }

    return {
        score: score,
        level: level,
        reasons: reasons
    };
}


// ========================================
// 3. 顯示安全檢測結果
// ========================================

function showResult(url) {

    const result = checkURL(url);

    riskBox.className = "risk-box";
    riskLevel.textContent = result.level;

    if (result.score === null) {
        riskScore.textContent = "風險分數：不適用";
    } else {
        riskScore.textContent =
            "風險分數：" + result.score + " / 8";
    }

    urlOutput.textContent = url;

    if (result.reasons.length === 0) {
        reasonOutput.textContent =
            "未發現符合目前規則的風險特徵。";
    } else {
        reasonOutput.textContent =
            result.reasons.join("\n");
    }

    // 根據風險等級設定顏色與安全建議
    if (result.level === "高風險") {

        riskBox.classList.add("high");
        adviceOutput.textContent =
            "建議不要直接開啟此網址。";

    } else if (result.level === "中風險") {

        riskBox.classList.add("medium");
        adviceOutput.textContent =
            "建議先確認網址來源及網站身分。";

    } else if (result.level === "低風險") {

        riskBox.classList.add("low");
        adviceOutput.textContent =
            "目前未發現明顯風險，但仍需保持警覺。";

    } else {

        riskBox.classList.add("unknown");
        adviceOutput.textContent =
            "請確認 QR Code 的內容。";
    }
}


// ========================================
// 4. 顯示錯誤訊息
// ========================================

function showError(message, advice) {

    riskBox.className = "risk-box unknown";
    riskLevel.textContent = "無法檢測";
    riskScore.textContent = "風險分數：不適用";

    urlOutput.textContent = "尚無結果";
    reasonOutput.textContent = message;
    adviceOutput.textContent = advice;
}


// ========================================
// 5. 清除檢測結果
// ========================================

function resetResult() {

    riskBox.className = "risk-box";
    riskLevel.textContent = "等待檢測";
    riskScore.textContent = "風險分數：-- / 8";

    urlOutput.textContent = "尚無結果";
    reasonOutput.textContent = "尚無結果";
    adviceOutput.textContent = "尚無結果";
}

function clearImage() {

    taskId++;

    if (imageURL !== null) {
        URL.revokeObjectURL(imageURL);
        imageURL = null;
    }

    imageInput.value = "";
    preview.removeAttribute("src");
    preview.hidden = true;
    placeholder.hidden = false;
    placeholder.textContent = "尚未上傳圖片";
}


// ========================================
// 6. 上傳與預覽圖片
// ========================================

imageInput.addEventListener("change", function () {

    taskId++;
    resetResult();

    if (imageURL !== null) {
        URL.revokeObjectURL(imageURL);
        imageURL = null;
    }

    preview.removeAttribute("src");
    preview.hidden = true;
    placeholder.hidden = false;

    const file = imageInput.files[0];

    if (!file) {
        return;
    }

    // 限制圖片大小為 10 MB
    if (file.size > 10 * 1024 * 1024) {

        clearImage();

        showError(
            "圖片大小超過 10 MB。",
            "請選擇較小的圖片。"
        );

        return;
    }

    // 檢查圖片格式
    const allowedTypes = [
        "image/png",
        "image/jpeg",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {

        clearImage();

        showError(
            "不支援此圖片格式。",
            "請使用 PNG、JPG 或 WEBP 圖片。"
        );

        return;
    }

    imageURL = URL.createObjectURL(file);

    preview.src = imageURL;
    preview.hidden = false;
    placeholder.hidden = true;
});


// ========================================
// 7. QR Code 圖片辨識
// ========================================

scanBtn.addEventListener("click", async function () {

    const currentTask = ++taskId;

    if (!imageInput.files[0] || !imageURL) {

        showError(
            "請先上傳圖片。",
            "請選擇一張包含 QR Code 的圖片。"
        );

        return;
    }

    // 確認 jsQR 函式庫是否載入成功
    if (typeof jsQR !== "function") {

        showError(
            "QR Code 辨識函式庫載入失敗。",
            "請確認網路連線後重新整理網頁。"
        );

        return;
    }

    try {

        // 等待圖片載入完成
        await preview.decode();

        if (currentTask !== taskId) {
            return;
        }

        // 建立 Canvas 進行圖片處理
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        // 限制處理尺寸，減少記憶體負擔
        const maxSize = 2000;

        const scale = Math.min(
            1,
            maxSize / Math.max(
                preview.naturalWidth,
                preview.naturalHeight
            )
        );

        canvas.width = Math.max(
            1,
            Math.round(preview.naturalWidth * scale)
        );

        canvas.height = Math.max(
            1,
            Math.round(preview.naturalHeight * scale)
        );

        context.drawImage(
            preview,
            0,
            0,
            canvas.width,
            canvas.height
        );

        const imageData = context.getImageData(
            0,
            0,
            canvas.width,
            canvas.height
        );

        // 使用 jsQR 辨識 QR Code
        const code = jsQR(
            imageData.data,
            imageData.width,
            imageData.height
        );

        if (code && code.data) {

            showResult(code.data);

        } else {

            showError(
                "無法辨識 QR Code。",
                "請確認圖片是否清晰且包含完整的 QR Code。"
            );
        }

    } catch (error) {

        if (currentTask !== taskId) {
            return;
        }

        showError(
            "圖片處理失敗。",
            "請重新選擇有效的圖片。"
        );
    }
});


// ========================================
// 8. 清除圖片與結果按鈕
// ========================================

clearBtn.addEventListener("click", function () {

    clearImage();
    resetResult();

});


// ========================================
// 9. 快速體驗範例
// ========================================

document.getElementById("lowExample")
    .addEventListener("click", function () {

        clearImage();
        showResult("https://example.com");

    });

document.getElementById("mediumExample")
    .addEventListener("click", function () {

        clearImage();
        showResult("http://example.com");

    });

document.getElementById("highExample")
    .addEventListener("click", function () {

        clearImage();
        showResult("http://192.0.2.1");

    });
