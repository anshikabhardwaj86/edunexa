import api from "../services/api";

export default async function openFile(apiPath, fileName = "file") {
  const isPdf = fileName.toLowerCase().endsWith(".pdf");
  // Open the tab right away so the browser's popup blocker allows it
  const tab = isPdf ? window.open("", "_blank") : null;

  try {
    const { data } = await api.get(apiPath, { responseType: "blob" });
    const url = URL.createObjectURL(data);

    if (isPdf) {
      if (tab) tab.location.href = url;
      else window.open(url, "_blank");
    } else {
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
    }

    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    tab?.close();

    // Error bodies arrive as a blob here, so read the message out of it
    let message = "";
    try {
      message = JSON.parse(await err.response.data.text()).message;
    } catch {
      /* no readable message */
    }
    throw new Error(message || "Could not open the file.");
  }
}