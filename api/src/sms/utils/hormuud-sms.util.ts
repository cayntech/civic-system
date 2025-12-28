import axios from 'axios';

interface HormuudCredentials {
  username: string;
  password: string;
}

interface HormuudSmsResponse {
  success: boolean;
  message: string;
  refId?: string;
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

  try {
    // Generate authorization header
    const authHeader = generateAuthHeader(credentials);

    // Prepare request data
    const requestData = {
      refid: Date.now().toString(),
      mobile: phoneNumber, // Expects already formatted phone number
      message: message,
      senderid: senderId,
      validity: 5,
      delivery: 6,
    };

    // Send SMS via Hormuud API
    const response = await axios.post(apiUrl, requestData, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${authHeader}`,
      },
      timeout: 10000, // 10 seconds timeout
    });

    // Check if SMS was sent successfully
    if (response.status === 200) {
      return {
        success: true,
        message: 'SMS sent successfully',
        refId: requestData.refid,
      };
    } else {
      throw new Error(`Unexpected response status: ${response.status}`);
    }
  } catch (error: any) {
    if (axios.isAxiosError(error)) {
      const errorMessage = error.response?.data?.message || error.message;
      return {
        success: false,
        message: `Failed to send SMS: ${errorMessage}`,
      };
    }

    return {
      success: false,
      message: `Failed to send SMS: ${error.message}`,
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
