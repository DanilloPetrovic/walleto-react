import { Html5Qrcode } from "html5-qrcode";

export async function decodeQrFileWithHtml5Qrcode(file) {
  const probeId = "walleto-qr-file-probe";
  let host = document.getElementById(probeId);
  const created = !host;
  if (!host) {
    host = document.createElement("div");
    host.id = probeId;
    host.style.display = "none";
    document.body.appendChild(host);
  }

  const scanner = new Html5Qrcode(probeId, false);
  try {
    return await scanner.scanFile(file, true);
  } finally {
    try {
      await scanner.clear();
    } catch {}
    if (created && host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}
