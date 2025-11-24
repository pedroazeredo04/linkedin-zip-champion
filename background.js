
chrome.action.onClicked.addListener((tab) => {
  // Only run on LinkedIn tabs
  if (!tab.url || !tab.url.startsWith("https://www.linkedin.com")) {
    console.log("Not a LinkedIn tab, doing nothing.");
    return;
  }

  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["content.js"]
  });
});

