import api from "../services/api";

// Fetches a protected PDF (the login token is attached automatically)
// and shows it in a new browser tab.
export default async function openPdf(courseId, materialId) {
  // Open the tab right away so the browser's popup blocker allows it
  const tab = window.open("", "_blank");

  try {
    const { data } = await api.get(`/courses/${courseId}/materials/${materialId}/file`, {
      responseType: "blob",
    });
    const url = URL.createObjectURL(new Blob([data], { type: "application/pdf" }));

    if (tab) tab.location.href = url;
    else window.open(url, "_blank");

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