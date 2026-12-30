// ============================================================
// SAKLAR UTAMA FRONTEND:
// "yatta" = ON  (tampilkan form normal)
// "gomen" = OFF (tutup halaman & tampilkan 404)
// ============================================================
var PORTAL_STATUS = "gomen";

(function () {
  var portalMain = document.getElementById("portalMain");
  var gomenScreen = document.getElementById("gomenScreen");
  if (String(PORTAL_STATUS).toLowerCase() !== "yatta") {
    if (portalMain) portalMain.style.display = "none";
    if (gomenScreen) gomenScreen.style.display = "block";
    document.title = "404 - Halaman Dinonaktifkan";
    return;
  }
  if (portalMain) portalMain.style.display = "block";
  if (gomenScreen) gomenScreen.style.display = "none";

  var CONFIG = {
    GAS_URL: "https://script.google.com/macros/s/AKfycbx0pCCB1521Zc2kAQuDFlk6tUDzw6jRic7jfU5r0E034Z4TGfd4szSp8JGIcm5fgsnpQw/exec",
    GAME_ID: "RYNET_RVN002",
    TIMEOUT_MS: 15000
  };

  var EMAIL_RE = /^[a-z0-9](?!.*\.\.)[a-z0-9.]{4,28}[a-z0-9]@gmail\.com$/;
  var KODE_RE = /^RYN[A-Za-z0-9]{7}$/;
  var DEVICE_RE = /^TYN-[A-Z0-9]{8,20}$/;

  var form = document.getElementById("tynForm");
  var emailInput = document.getElementById("emailInput");
  var kodeInput = document.getElementById("kodeInput");
  var deviceInput = document.getElementById("deviceInput");
  var btnSubmit = document.getElementById("btnSubmit");
  var btnSpinner = document.getElementById("btnSpinner");
  var btnText = document.getElementById("btnText");
  var alertBox = document.getElementById("alertBox");
  var resultCard = document.getElementById("resultCard");
  var tokenOutput = document.getElementById("tokenOutput");
  var resultMeta = document.getElementById("resultMeta");
  var btnCopyToken = document.getElementById("btnCopyToken");

  function setLoading(loading) {
    btnSubmit.disabled = loading;
    btnSpinner.style.display = loading ? "inline-block" : "none";
    btnText.textContent = loading ? "MEMPROSES..." : "AMBIL TOKEN VERIFIKASI";
  }

  function showError(msg) {
    alertBox.textContent = msg;
    alertBox.style.display = "block";
    resultCard.style.display = "none";
  }

  function clearError() {
    alertBox.textContent = "";
    alertBox.style.display = "none";
  }

  function formatDateId(ms) {
    try {
      return new Date(Number(ms)).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric"
      });
    } catch (e) {
      return "";
    }
  }

  function requestJsonp(params) {
    return new Promise(function (resolve, reject) {
      var cbName = "__rn_tyn_cb_" + Date.now() + "_" + Math.floor(Math.random() * 100000);
      var script = document.createElement("script");
      var done = false;
      var timer = setTimeout(function () {
        cleanup();
        reject(new Error("Koneksi ke server timeout."));
      }, CONFIG.TIMEOUT_MS);

      function cleanup() {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
        if (script && script.parentNode) script.parentNode.removeChild(script);
      }

      window[cbName] = function (data) {
        cleanup();
        resolve(data);
      };

      script.onerror = function () {
        cleanup();
        reject(new Error("Gagal terhubung ke server GAS."));
      };

      var qs = ["callback=" + encodeURIComponent(cbName)];
      for (var k in params) {
        if (Object.prototype.hasOwnProperty.call(params, k)) {
          qs.push(encodeURIComponent(k) + "=" + encodeURIComponent(String(params[k])));
        }
      }
      script.src = CONFIG.GAS_URL + "?" + qs.join("&");
      script.async = true;
      document.body.appendChild(script);
    });
  }

  function requestVerifyTyn(email, kode, devId) {
    var payload = {
      action: "verify_tyn",
      game: CONFIG.GAME_ID,
      email_user: email,
      kode_akses: kode,
      id_device: devId
    };

    return fetch(CONFIG.GAS_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    })
      .then(function (resp) {
        if (!resp.ok) throw new Error("NET_ERR");
        return resp.json();
      })
      .catch(function () {
        return requestJsonp(payload);
      });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearError();

    var email = String(emailInput.value || "").trim().toLowerCase();
    var kode = String(kodeInput.value || "").trim().toUpperCase();
    var devId = String(deviceInput.value || "").trim().toUpperCase();

    if (!EMAIL_RE.test(email)) {
      showError("Format email @gmail.com tidak valid.");
      return;
    }
    if (!KODE_RE.test(kode)) {
      showError("Kode akses harus 10 karakter diawali RYN.");
      return;
    }
    if (!DEVICE_RE.test(devId)) {
      showError("ID Perangkat harus diawali TYN-.");
      return;
    }

    setLoading(true);
    requestVerifyTyn(email, kode, devId)
      .then(function (data) {
        setLoading(false);
        if (!data || data.ok !== true || !data.token) {
          showError((data && data.message) || "Verifikasi gagal. Periksa kembali data Anda.");
          return;
        }
        tokenOutput.value = data.token;
        var expLabel = data.expires_at ? " • Berlaku hingga <strong>" + formatDateId(data.expires_at) + "</strong>" : "";
        resultMeta.innerHTML = "Untuk ID: <strong>" + devId + "</strong>" + expLabel;
        resultCard.style.display = "block";
      })
      .catch(function (err) {
        setLoading(false);
        showError((err && err.message) || "Tidak dapat terhubung ke server.");
      });
  });

  btnCopyToken.addEventListener("click", function () {
    tokenOutput.select();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(tokenOutput.value);
      } else {
        document.execCommand("copy");
      }
    } catch (e) {}
    btnCopyToken.textContent = "Tersalin!";
    setTimeout(function () {
      btnCopyToken.textContent = "Copy Token";
    }, 1800);
  });
})();
