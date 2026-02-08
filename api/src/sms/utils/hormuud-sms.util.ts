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

/**
 * Send SMS via Hormuud API
 * Phone number should already be formatted (252XXXXXXXXX)
 */
export async function sendHormuudSms(
  phoneNumber: string,
  message: string,
  credentials: HormuudCredentials,
): Promise<HormuudSmsResponse> {
  const apiUrl = 'https://smsapi.hormuud.com/api/sms/Send';
  const senderId = 'SOM Revision';
  const refId = Date.now().toString();

  try {
    // Generate authorization header
    const authHeader = generateAuthHeader(credentials);

    // Prepare request data
    const requestData = {
      refid: refId,
      mobile: phoneNumber, // Expects already formatted phone number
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
      timeout: 10000, // 10 seconds timeout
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

    // Failure response with structured data (e.g., ResponseCode "201")
    return {
      success: false,
      message: apiResponse.Data?.Description || apiResponse.ResponseMessage || 'Failed to send SMS',
      refId: refId,
    };
  } catch (error: any) {
    if (axios.isAxiosError(error)) {
      // Handle the case where the API returns a generic error object like { "Message": "An error has occurred." }
      const apiError = error.response?.data;
      const errorMessage = apiError?.Message || apiError?.ResponseMessage || error.message;

      // Also handle the case where the error response follows the structured format but is returned with a non-200 status code
      const description = apiError?.Data?.Description;

      return {
        success: false,
        message: description ? `Failed to send SMS: ${description}` : `Failed to send SMS: ${errorMessage}`,
        refId: refId,
      };
    }

    return {
      success: false,
      message: `Failed to send SMS: ${error.message}`,
      refId: refId,
    };
  }
}

/**
 * Generate base64 authorization header for Hormuud API
 */
function generateAuthHeader(credentials: HormuudCredentials): string {
  const authString = `${credentials.username}:${credentials.password}`;
  return Buffer.from(authString).toString('base64');
}
