import React from 'react';
import { createRoot } from 'react-dom/client';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import TriggerModal from './src/pages/sms-messages/components/TriggerModal';
import { smsMessageApi } from './src/store/api/smsMessageApi';
import { recipientApi } from './src/store/api/recipientApi';
import { recipientGroupApi } from './src/store/api/recipientGroupApi';
import { SmsMessageStatus, SmsMessageType } from './src/types/smsMessage';
import './src/tailwind.css';

window.fetch = async (input) => {
    const pathname = new URL(input instanceof Request ? input.url : String(input)).pathname;
    const recipients = [
        { _id: 'sample-1', name: 'Example A', phoneNumber: '+252610000001', location: 'Kahda' },
        { _id: 'sample-2', name: 'Example B', phoneNumber: '+252610000002', location: 'Hodan' },
    ];
    const groups = [
        { _id: 'kahda', name: 'Copy of Kahda and Waberi part 3', isActive: true, recipients: ['sample-1'] },
        { _id: 'hodan', name: 'Copy of Hodan list part 3', isActive: true, recipients: ['sample-2'] },
    ];
    if (pathname.endsWith('/recipients')) return Response.json({ docs: recipients });
    if (pathname.endsWith('/recipient-groups')) return Response.json({ docs: groups });
    if (pathname.endsWith('/recipients/preview')) return Response.json({ deliverable: 1, skipped: 0 });
    return new Response(null, { status: 404 });
};

const apis = [smsMessageApi, recipientApi, recipientGroupApi];
const store = configureStore({
    reducer: Object.fromEntries(apis.map(api => [api.reducerPath, api.reducer])),
    middleware: (defaults) => defaults().concat(...apis.map(api => api.middleware)),
});
createRoot(document.getElementById('root')!).render(<Provider store={store}><TriggerModal isOpen setIsOpen={() => {}} message={{
    _id: 'test-message', campaign: 'test-campaign', title: 'Doorka dhalinyarada',
    content: 'Dhalinyaradu waa mustaqbalka dalka. Ka qaybgalka doorashada waxay siineysaa fursad ay ku dhisaan hoggaan wanaagsan.',
    status: SmsMessageStatus.READY, messageType: SmsMessageType.EDUCATION, languageCode: 'so', isActive: true, createdAt: '', updatedAt: '',
}} /></Provider>);
