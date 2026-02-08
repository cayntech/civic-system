import axios from 'axios';

interface HormuudCredentials {
  username: string;
  password: string;
}

interface HormuudSmsResponse {
  success: boolean;
  message: string;
  refId?: string;
  messageId?: string;
  data?: any;
}

interface HormuudApiSuccessData {
  MessageID: string;
  Description: string;
  DeliveryCallBack: string | null;
  Details: {
    TextLength: number;
    TotalCharacters: number;
    TotalSMS: number;
    IsGMS7Bit: boolean;
    ContainsUnicode: boolean;
    IsMultipart: boolean;
    ExtensionSet: any[];
    UnicodeSet: any[];
    MessageParts: string[];
  } | null;
}

interface HormuudApiResponse {
  ResponseCode: string; // "200" for success, other for failure
  ResponseMessage: string;
  Data: HormuudApiSuccessData;
}

// Token Caching
interface CachedToken {
  accessToken: string;
  expiresAt: number;
}
const tokenCache: Record<string, CachedToken> = {};

/**
 * Get access token from Hormuud API with in-memory caching
 */
export async function getHormuudAccessToken(credentials: HormuudCredentials): Promise<string> {
  if (!credentials.username || !credentials.password) {
    throw new Error('Hormuud Token Generation Failed: Missing username or password in provider parameters');
  }

  const cacheKey = credentials.username;
  const now = Date.now();

  // Return cached token if still valid (with 1-minute buffer)
  if (tokenCache[cacheKey] && tokenCache[cacheKey].expiresAt > now + 60000) {
    return tokenCache[cacheKey].accessToken;
  }

  const url = 'https://smsapi.hormuud.com/token';
  // Use a string body to ensure compatibility with all axios/server environments
  const body = `username=${encodeURIComponent(credentials.username)}&password=${encodeURIComponent(credentials.password)}&grant_type=password`;

  try {
    const response = await axios.post(url, body, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
    });

    const { access_token, expires_in } = response.data;
    tokenCache[cacheKey] = {
      accessToken: access_token,
      expiresAt: now + (expires_in || 86400) * 1000,
    };

    console.log('Hormuud Token Generated:', access_token);

    return access_token;
  } catch (error: any) {
    const apiError = error.response?.data;
    const errorMsg = apiError?.error_description || apiError?.error || apiError?.Message || error.message;
    throw new Error(`Hormuud Token Generation Failed: ${errorMsg}`);
  }
}

/**
 * Check Balance via Hormuud API
 */
export async function checkHormuudBalance(credentials: HormuudCredentials): Promise<any> {
  const url = 'https://smsapi.hormuud.com/api/checkbalance';
  try {
    const token = await getHormuudAccessToken(credentials);
    const response = await axios.post(
      url,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return response.data;
  } catch (error: any) {
    throw new Error(`Hormuud Balance Check Failed: ${error.message}`);
  }
}

/**
 * Send Single SMS via Hormuud API (Legacy Basic Auth)
 * Matches endpoint: POST api/sms/Send
 * Phone number should already be formatted (252XXXXXXXXX)
 */
export async function sendHormuudSmsBasic(
  phoneNumber: string,
  message: string,
  credentials: HormuudCredentials,
  refId: string = Date.now().toString(),
): Promise<HormuudSmsResponse> {
  const apiUrl = 'https://smsapi.hormuud.com/api/sms/Send';
  const senderId = 'SOM Revision';

  try {
    // Generate authorization header
    const authHeader = generateAuthHeader(credentials);

    // Prepare request data
    const requestData = {
      refid: refId,
      mobile: phoneNumber,
      message: message,
      senderid: senderId,
      validity: 5,
      delivery: 6,
    };

    // Send SMS via Hormuud API
    const response = await axios.post<HormuudApiResponse>(apiUrl, requestData, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${authHeader}`,
      },
      timeout: 10000,
    });

    const apiResponse = response.data;

    // Success response: ResponseCode "200"
    if (apiResponse.ResponseCode === '200') {
      return {
        success: true,
        message: apiResponse.Data?.Description || 'SMS sent successfully',
        refId: refId,
        messageId: apiResponse.Data?.MessageID,
        data: apiResponse.Data,
      };
    }

    // Failure response
    return {
      success: false,
      message: apiResponse.Data?.Description || apiResponse.ResponseMessage || 'Failed to send SMS',
      refId: refId,
    };
  } catch (error: any) {
    const apiError = error.response?.data;
    const errorMessage = apiError?.Message || apiError?.ResponseMessage || error.message;

    return {
      success: false,
      message: `Failed to send SMS: ${errorMessage}`,
      refId: refId,
    };
  }
}

/**
 * Send Single SMS via Hormuud API (New Bearer Token-based)
 * Matches endpoint: POST api/SendSMS
 */
export async function sendHormuudSmsBearer(
  phoneNumber: string,
  message: string,
  credentials: HormuudCredentials,
  refId: string = Date.now().toString(),
): Promise<HormuudSmsResponse> {
  const apiUrl = 'https://smsapi.hormuud.com/api/SendSMS';
  const senderId = 'Hopeline';

  try {
    const token = await getHormuudAccessToken(credentials);

    const requestData = {
      refid: refId,
      mobile: phoneNumber,
      message: message,
      senderid: senderId,
      mType: -1,
      eType: -1,
      validity: 0,
      delivery: 0,
      UDH: '',
      RequestDate: '',
    };

    const response = await axios.post<HormuudApiResponse>(apiUrl, requestData, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      timeout: 10000,
    });

    const apiResponse = response.data;

    if (apiResponse.ResponseCode === '200') {
      return {
        success: true,
        message: apiResponse.Data?.Description || apiResponse.ResponseMessage,
        refId: refId,
        messageId: apiResponse.Data?.MessageID,
        data: apiResponse.Data,
      };
    }

    return {
      success: false,
      message: apiResponse.Data?.Description || apiResponse.ResponseMessage || 'Failed to send SMS',
      refId: refId,
    };
  } catch (error: any) {
    const apiError = error.response?.data;
    const errorMessage = apiError?.Message || apiError?.ResponseMessage || error.message;

    return {
      success: false,
      message: `Failed to send SMS: ${errorMessage}`,
      refId: refId,
    };
  }
}

/**
 * Send Bulk SMS via Hormuud API (Max 20 per call)
 * Auto-splits messages into chunks of 20
 */
export async function sendHormuudBulkSms(
  messages: any[],
  credentials: HormuudCredentials,
): Promise<HormuudSmsResponse[]> {
  const apiUrl = 'https://smsapi.hormuud.com/api/Outbound/SendBulkSMS';
  const results: HormuudSmsResponse[] = [];

  // Split into chunks of 20
  for (let i = 0; i < messages.length; i += 20) {
    const chunk = messages.slice(i, i + 20);
    try {
      const token = await getHormuudAccessToken(credentials);
      const response = await axios.post<HormuudApiResponse>(apiUrl, chunk, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const apiResponse = response.data;
      results.push({
        success: apiResponse.ResponseCode === '200',
        message: apiResponse.ResponseMessage,
        messageId: apiResponse.Data?.MessageID,
        data: apiResponse.Data,
      });
    } catch (error: any) {
      results.push({
        success: false,
        message: `Bulk Chunk Failed: ${error.message}`,
      });
    }
  }

  return results;
}

/**
 * Get Delivery Status via Hormuud API (POST)
 */
export async function getHormuudDeliveryStatus(
  messageId: string,
  credentials: HormuudCredentials,
): Promise<any> {
  const url = 'https://smsapi.hormuud.com/api/GetDelivery';
  try {
    const token = await getHormuudAccessToken(credentials);
    const response = await axios.post(
      url,
      { MessageID: messageId },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      },
    );
    return response.data;
  } catch (error: any) {
    throw new Error(`Hormuud Delivery Status POST Failed: ${error.message}`);
  }
}

/**
 * Get Delivery Status via Hormuud API (GET)
 */
export async function getHormuudDeliveryStatusGet(
  messageId: string,
  credentials: HormuudCredentials,
): Promise<any> {
  const url = `https://smsapi.hormuud.com/api/Delivery/GetDelivery/${messageId}`;
  try {
    const token = await getHormuudAccessToken(credentials);
    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data;
  } catch (error: any) {
    throw new Error(`Hormuud Delivery Status GET Failed: ${error.message}`);
  }
}

/**
 * Backward compatibility alias for sendHormuudSmsBasic
 */
export const sendHormuudSms = sendHormuudSmsBasic;

/**
 * Generate base64 authorization header for Hormuud API (Legacy)
 */
function generateAuthHeader(credentials: HormuudCredentials): string {
  const authString = `${credentials.username}:${credentials.password}`;
  return Buffer.from(authString).toString('base64');
}

export interface HormuudInboundMessage {
  Sender: string;
  MessageText: string;
  ShortCode: string;
  TimeSent: string;
  MessageId?: string;
}

/**
 * Handle inbound SMS messages from Hormuud callback
 * Returns the parsed message data and the required acknowledgment response
 */
export function handleHormuudInbound(data: any): {
  message: HormuudInboundMessage,
  response: { ResponseCode: string, ResponseMessage: string }
} {
  const inboundMessage: HormuudInboundMessage = {
    Sender: data.Sender,
    MessageText: data.MessageText,
    ShortCode: data.ShortCode,
    TimeSent: data.TimeSent,
    MessageId: data.MessageId || data.MessageID,
  };

  return {
    message: inboundMessage,
    response: {
      ResponseCode: '200',
      ResponseMessage: 'SUCCESS',
    }
  };
}
