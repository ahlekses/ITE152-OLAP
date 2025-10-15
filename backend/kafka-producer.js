const { Kafka } = require('kafkajs');

// Kafka configuration
const kafka = new Kafka({
  clientId: 'backend-app',
  brokers: [process.env.KAFKA_BROKER || 'kafka:9092'],
  retry: {
    initialRetryTime: 300,
    retries: 10
  }
});

const producer = kafka.producer();

// Connect to Kafka
async function connectProducer() {
  try {
    await producer.connect();
    console.log('Kafka producer connected successfully');
  } catch (error) {
    console.error('Error connecting to Kafka:', error);
    throw error;
  }
}

// Send message to Kafka topic
async function sendMessage(topic, message) {
  try {
    await producer.send({
      topic: topic,
      messages: [
        {
          key: message.key || null,
          value: JSON.stringify(message.value),
          timestamp: Date.now().toString()
        }
      ]
    });
    console.log(`Message sent to topic ${topic}:`, message);
  } catch (error) {
    console.error('Error sending message to Kafka:', error);
    throw error;
  }
}

// Send batch of messages
async function sendBatch(topic, messages) {
  try {
    const formattedMessages = messages.map(msg => ({
      key: msg.key || null,
      value: JSON.stringify(msg.value),
      timestamp: Date.now().toString()
    }));

    await producer.send({
      topic: topic,
      messages: formattedMessages
    });
    console.log(`Batch of ${messages.length} messages sent to topic ${topic}`);
  } catch (error) {
    console.error('Error sending batch to Kafka:', error);
    throw error;
  }
}

// Disconnect producer
async function disconnectProducer() {
  try {
    await producer.disconnect();
    console.log('Kafka producer disconnected');
  } catch (error) {
    console.error('Error disconnecting producer:', error);
  }
}

module.exports = {
  connectProducer,
  sendMessage,
  sendBatch,
  disconnectProducer
};