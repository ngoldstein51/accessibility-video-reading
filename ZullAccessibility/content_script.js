const observer = new MutationObserver((mutationsList, observer) => {
  if (document.querySelector('.ytd-channel-name')) {
    preProcessAndStartScript();
    observer.disconnect();
  }
});

observer.observe(document.body, { childList: true, subtree: true });

function preProcessAndStartScript() {
	var youtuber = document.getElementsByClassName("ytd-channel-name");
	var videoURL = youtuber.namedItem("text-container").baseURI;
	youtuber = youtuber.namedItem("text-container").querySelector('#text').title

	if(youtuber == 'Zullie the Witch') {
		parseGeminiTranscription(videoURL);
	}
}

async function parseGeminiTranscription(videoURL) {
	const video = document.querySelector("video");
	const playButton = document.getElementsByClassName("ytp-play-button").item(0);
	playButton.click();
	
	const transcripts_js_URL = chrome.runtime.getURL("transcripts.js");
	const transcripts_js = await import(transcripts_js_URL);

	var voiceLines = transcripts_js.getVoiceLines(videoURL);
	
	if(voiceLines !== undefined) {
		voiceLines = voiceLines.split('\n');
		var voiceLineDict = {};
		
		voiceLines.forEach(line => {
			var time = line.split(']')[0].replace('[','');
			time = Number(time.split(':')[0]) * 60 + Number(time.split(':')[1]);
			var text = line.split(']')[1];
			voiceLineDict[time] = text;
		}); 
		
		setTimeout(() => {
			runTTSAlongsideVideo(video, playButton, voiceLineDict);
		}, 3000); //wait for 3s to simulate AI transcript generation
	}
}


function runTTSAlongsideVideo(video, playButton, voiceLineDict){
	video.currentTime = 0;
	playButton.click();
	
	var lastTime;
	const intervalId = setInterval(() => {
		var timestamp = Math.trunc(video.currentTime);
		
		if (video.currentTime == video.duration) {
			clearInterval(intervalId);
		}
		
		const synth = window.speechSynthesis;
		const voice = window.speechSynthesis.getVoices()[5];
		
		if(timestamp in voiceLineDict && timestamp != lastTime) {
			var toSpeak = new SpeechSynthesisUtterance(voiceLineDict[timestamp]);
			toSpeak.voice = voice;
			synth.speak(toSpeak);
		}
		lastTime = timestamp;
	}, 500);
}

async function makeRestCall(prompt) {
	console.log("Prompt: " + prompt);
  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
	method: 'POST',
	headers: {
	'x-goog-api-key': '',
	'Content-Type': 'application/json' 
	},
    body:`{
    "contents": [
      {
        "parts": [
          {
            "text": "`+ prompt + `" 
          }
        ]
      }
    ]
  }`
	});

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
    

  } catch (error) {
    console.error('Error making REST call:', error);
  }
}
