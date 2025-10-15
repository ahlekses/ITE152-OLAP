
const { RTCPeerConnection } = require('wrtc');

const TOPIC = 'events.views';

async function handleOffer(offerSdp, kafkaProducer) {
  const pc = new RTCPeerConnection({
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
  });

  return new Promise(async (resolve, reject) => {
    let answered = false;

    pc.ondatachannel = (event) => {
      const dc = event.channel;
      console.log('📡 DataChannel received:', dc.label);

      dc.onmessage = async (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          console.log('📥 Received event:', msg);

          await kafkaProducer.send({
            topic: TOPIC,
            messages: [{ value: JSON.stringify(msg) }]
          });
        } catch (err) {
          console.error('Kafka send error:', err);
        }
      };

      dc.onopen = () => console.log('✅ DataChannel open on server');
      dc.onclose = () => console.log('❌ DataChannel closed');
    };

    pc.onicecandidate = (e) => {
      if (e.candidate) console.log('Server ICE candidate generated');
    };

    try {
      await pc.setRemoteDescription({ type: 'offer', sdp: offerSdp });
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      answered = true;
      resolve(pc.localDescription.sdp);
    } catch (err) {
      if (!answered) reject(err);
      else console.error(err);
    }
  });
}

module.exports = { handleOffer };
