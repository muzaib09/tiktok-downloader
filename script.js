// variables
var videoLink = document.getElementById("videoLink");
var pasteBtn = document.getElementById("pasteBtn");
var downloadBtn = document.getElementById("downloadBtn");
var message = document.getElementById("message");
var result = document.getElementById("result");
var player = document.getElementById("player");
var videoTitle = document.getElementById("videoTitle");
var videoAuthor = document.getElementById("videoAuthor");
var qualityBox = document.getElementById("qualityBox");
var saveBtn = document.getElementById("saveBtn");
var historyList = document.getElementById("historyList");
var emptyHistory = document.getElementById("emptyHistory");
var clearBtn = document.getElementById("clearBtn");

var videoUrl = "";
var fileName = "tiktok-video.mp4";
var selectedQuality = "";
var currentVideo = null;
var downloads = [];

// load saved downloads from localStorage
try {
  downloads = JSON.parse(localStorage.getItem("tiktokDownloads")) || [];
} catch (error) {
  downloads = [];
}

// show message function
function showMessage(text, isError) {
  message.textContent = text;
  if (isError) {
    message.classList.add("error");
  } else {
    message.classList.remove("error");
  }
}

// save downloads list function
function saveDownloads() {
  localStorage.setItem("tiktokDownloads", JSON.stringify(downloads));
}

// format file size function
function formatSize(bytes) {
  if (!bytes) {
    return "";
  }
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}

// download video file function
function downloadFile(url, name, button) {
  var oldText = button.textContent;
  button.disabled = true;
  button.textContent = "Downloading...";

  // download video as blob so it saves directly in device
  fetch(url)
    .then(function (response) {
      return response.blob();
    })
    .then(function (blob) {
      var blobUrl = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = blobUrl;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);

      button.disabled = false;
      button.textContent = oldText;
      showMessage("Download started. Check your downloads folder.", false);
    })
    .catch(function () {
      // fallback: open video in new tab
      button.disabled = false;
      button.textContent = oldText;
      window.open(url, "_blank");
      showMessage("Video opened in a new tab. Long-press to save it.", false);
    });
}

// show all downloaded videos function
function renderHistory() {
  historyList.innerHTML = "";

  if (downloads.length === 0) {
    emptyHistory.style.display = "block";
    clearBtn.classList.add("hidden");
    return;
  }

  emptyHistory.style.display = "none";
  clearBtn.classList.remove("hidden");

  downloads.forEach(function (item, index) {
    var card = document.createElement("div");
    card.className = "history-item";

    var img = document.createElement("img");
    img.src = item.cover;
    img.alt = "Video thumbnail";

    var info = document.createElement("div");
    info.className = "history-info";

    var title = document.createElement("h4");
    title.textContent = item.title;

    var author = document.createElement("p");
    author.textContent = item.author + (item.quality ? " • " + item.quality : "");

    var date = document.createElement("p");
    date.textContent = item.date;

    info.appendChild(title);
    info.appendChild(author);
    info.appendChild(date);

    var actions = document.createElement("div");
    actions.className = "history-actions";

    var againBtn = document.createElement("button");
    againBtn.className = "small-btn";
    againBtn.textContent = "Save Again";
    againBtn.addEventListener("click", function () {
      downloadFile(item.url, item.fileName || "tiktok-video.mp4", againBtn);
    });

    var removeBtn = document.createElement("button");
    removeBtn.className = "remove-btn";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", function () {
      downloads.splice(index, 1);
      saveDownloads();
      renderHistory();
    });

    actions.appendChild(againBtn);
    actions.appendChild(removeBtn);

    card.appendChild(img);
    card.appendChild(info);
    card.appendChild(actions);
    historyList.appendChild(card);
  });
}

// add video to downloaded list function
function addToHistory(video) {
  // remove same video + quality if already in list
  downloads = downloads.filter(function (item) {
    return item.url !== video.url;
  });

  // newest video on top
  downloads.unshift(video);
  saveDownloads();
  renderHistory();
}

// select quality function
function selectQuality(quality, button) {
  videoUrl = quality.url;
  fileName = quality.fileName;
  selectedQuality = quality.label;

  // remove selected class from all buttons
  var buttons = qualityBox.querySelectorAll(".quality-btn");
  buttons.forEach(function (btn) {
    btn.classList.remove("selected");
  });
  button.classList.add("selected");

  // play selected quality inside website (audio has no video preview)
  if (quality.isAudio) {
    player.pause();
    showMessage("Audio selected. Tap Save Audio to Device.", false);
    saveBtn.textContent = "Save Audio to Device";
  } else {
    player.src = quality.url;
    player.poster = currentVideo.cover;
    player.load();
    player.play().catch(function () {
      // browser blocked autoplay, user can tap play
    });
    showMessage(quality.label + " selected. Tap Save Video to Device.", false);
    saveBtn.textContent = "Save Video to Device";
  }
}

// show quality options function
function showQualities(data) {
  qualityBox.innerHTML = "";

  // all quality options from api
  var qualities = [];

  if (data.hdplay) {
    qualities.push({
      label: "HD - No Watermark",
      size: formatSize(data.hd_size),
      url: data.hdplay,
      fileName: "tiktok-video-hd.mp4",
      isAudio: false
    });
  }

  if (data.play) {
    qualities.push({
      label: "No Watermark",
      size: formatSize(data.size),
      url: data.play,
      fileName: "tiktok-video.mp4",
      isAudio: false
    });
  }

  if (data.wmplay) {
    qualities.push({
      label: "With Watermark",
      size: formatSize(data.wm_size),
      url: data.wmplay,
      fileName: "tiktok-video-watermark.mp4",
      isAudio: false
    });
  }

  if (data.music) {
    qualities.push({
      label: "Audio Only (MP3)",
      size: "",
      url: data.music,
      fileName: "tiktok-audio.mp3",
      isAudio: true
    });
  }

  qualities.forEach(function (quality, index) {
    var button = document.createElement("button");
    button.className = "quality-btn";
    button.textContent = quality.label;

    if (quality.size !== "") {
      var small = document.createElement("small");
      small.textContent = quality.size;
      button.appendChild(small);
    }

    button.addEventListener("click", function () {
      selectQuality(quality, button);
    });

    qualityBox.appendChild(button);

    // select first quality by default so video starts playing
    if (index === 0) {
      selectQuality(quality, button);
    }
  });
}

// paste button function
pasteBtn.addEventListener("click", function () {
  navigator.clipboard.readText().then(function (text) {
    videoLink.value = text;
    showMessage("Link pasted. Now tap Download Video.", false);
  }).catch(function () {
    showMessage("Clipboard access denied. Paste the link manually.", true);
  });
});

// download button function
downloadBtn.addEventListener("click", function () {
  var link = videoLink.value.trim();

  // check empty link
  if (link === "") {
    showMessage("Please paste a TikTok video link first.", true);
    return;
  }

  // check valid tiktok link
  if (link.indexOf("tiktok.com") === -1) {
    showMessage("This is not a valid TikTok link.", true);
    return;
  }

  // loading state
  downloadBtn.disabled = true;
  downloadBtn.textContent = "Fetching video...";
  result.classList.add("hidden");
  player.pause();
  showMessage("", false);

  // call api function
  var apiUrl = "https://www.tikwm.com/api/?url=" + encodeURIComponent(link);

  fetch(apiUrl)
    .then(function (response) {
      return response.json();
    })
    .then(function (data) {
      downloadBtn.disabled = false;
      downloadBtn.textContent = "Download Video";

      // check api result
      if (data.code !== 0 || !data.data) {
        showMessage("Video not found. Check the link and try again.", true);
        return;
      }

      // save current video details
      currentVideo = {
        title: data.data.title || "TikTok Video",
        author: "@" + data.data.author.unique_id,
        cover: data.data.cover
      };

      // show result and ask user for quality
      videoTitle.textContent = currentVideo.title;
      videoAuthor.textContent = currentVideo.author;
      result.classList.remove("hidden");
      showQualities(data.data);
      showMessage("Video fetched. Choose your quality below.", false);
    })
    .catch(function () {
      downloadBtn.disabled = false;
      downloadBtn.textContent = "Download Video";
      showMessage("Something went wrong. Check your internet and try again.", true);
    });
});

// save button function
saveBtn.addEventListener("click", function () {
  if (videoUrl === "" || currentVideo === null) {
    showMessage("Please choose a quality first.", true);
    return;
  }

  // add to downloaded videos list below
  addToHistory({
    title: currentVideo.title,
    author: currentVideo.author,
    cover: currentVideo.cover,
    url: videoUrl,
    fileName: fileName,
    quality: selectedQuality,
    date: new Date().toLocaleString()
  });

  downloadFile(videoUrl, fileName, saveBtn);
});

// clear all button function
clearBtn.addEventListener("click", function () {
  downloads = [];
  saveDownloads();
  renderHistory();
  showMessage("Downloaded videos list cleared.", false);
});

// show saved videos on page load
renderHistory();

// register service worker so the site can install as an app
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(function () {
    // service worker not supported, website still works normally
  });
}
