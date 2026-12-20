import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
} from '@aws-sdk/lib-dynamodb';

const client = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: 'us-east-1' })
);

async function testConnection() {
  try {
    const result = await client.send(
      new GetCommand({
        TableName: 'WarmStopShelters',
        Key: { shelterID: 'HYD-DEMO-001' },
      })
    );

    console.log('DynamoDB connection successful!');
    console.log('Demo shelter:', result.Item ?? 'No item found');
  } catch (error) {
    console.error('DynamoDB connection failed:', error);
    process.exitCode = 1;
  }
}

testConnection();
