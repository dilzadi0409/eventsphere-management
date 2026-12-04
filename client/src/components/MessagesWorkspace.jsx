import { useCallback, useEffect, useState } from 'react';
import { Send, User } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from './LoadingSpinner';

export default function MessagesWorkspace({ defaultChannel = 'inquiry', title = 'Messages' }) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { addToast } = useToast();

  const [contacts, setContacts] = useState([]);
  const [selectedPeer, setSelectedPeer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);

  const loadContactsAndMessages = useCallback(async () => {
    try {
      const [cRes, mRes] = await Promise.all([
        api.get('/messages/contacts'),
        api.get('/messages?limit=50'),
      ]);
      const contactList = cRes.data.contacts || [];
      setContacts(contactList);
      setMessages(mRes.data.messages || []);
      if (!selectedPeer && contactList.length > 0) {
        setSelectedPeer(contactList[0]);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedPeer]);

  useEffect(() => {
    loadContactsAndMessages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!socket) return undefined;
    const onNewMessage = (msg) => {
      setMessages((prev) => [msg, ...prev]);
    };
    socket.on('message:new', onNewMessage);
    return () => socket.off('message:new', onNewMessage);
  }, [socket]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!selectedPeer || !content.trim()) return;
    try {
      const res = await api.post('/messages', {
        receiverId: selectedPeer._id,
        subject: subject || 'Direct Message',
        content,
        channel: defaultChannel,
      });
      setMessages((prev) => [res.data.message, ...prev]);
      setContent('');
      setSubject('');
      addToast('Message sent', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to send message', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading conversations..." />;

  const threadMessages = selectedPeer
    ? [...messages]
        .filter(
          (m) =>
            (m.sender?._id === user?._id && m.receiver?._id === selectedPeer._id) ||
            (m.sender?._id === selectedPeer._id && m.receiver?._id === user?._id)
        )
        .reverse()
    : [];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-600">Real-time messaging across organizers, exhibitors, and attendees.</p>
      </div>

      <div className="card grid md:grid-cols-3 min-h-[480px] overflow-hidden">
        <div className="border-r border-slate-200 divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
          <div className="p-3 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            Contacts ({contacts.length})
          </div>
          {contacts.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">No contacts available yet.</p>
          ) : (
            contacts.map((c) => (
              <button
                key={c._id}
                type="button"
                onClick={() => setSelectedPeer(c)}
                className={`w-full text-left p-3.5 flex items-center gap-3 hover:bg-slate-50 transition-colors ${
                  selectedPeer?._id === c._id ? 'bg-indigo-50/70 border-l-4 border-indigo-600' : ''
                }`}
              >
                <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {c.companyName || c.name}
                  </p>
                  <p className="text-xs text-slate-500 truncate capitalize">
                    {c.role} • {c.email}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="md:col-span-2 flex flex-col justify-between">
          {selectedPeer ? (
            <>
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900">
                    {selectedPeer.companyName || selectedPeer.name}
                  </p>
                  <p className="text-xs text-slate-500 capitalize">
                    {selectedPeer.role} • {selectedPeer.email}
                  </p>
                </div>
              </div>

              <div className="flex-1 p-5 space-y-3 max-h-[360px] overflow-y-auto bg-slate-50/40">
                {threadMessages.length === 0 ? (
                  <p className="text-center text-sm text-slate-500 py-10">
                    No messages yet with {selectedPeer.name}. Start the conversation below!
                  </p>
                ) : (
                  threadMessages.map((msg) => {
                    const isMine = msg.sender?._id === user?._id;
                    return (
                      <div
                        key={msg._id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                            isMine
                              ? 'bg-indigo-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-900'
                          }`}
                        >
                          {msg.subject && (
                            <p
                              className={`text-[11px] font-semibold mb-0.5 ${
                                isMine ? 'text-indigo-200' : 'text-indigo-600'
                              }`}
                            >
                              {msg.subject}
                            </p>
                          )}
                          <p>{msg.content}</p>
                        </div>
                        <span className="text-[11px] text-slate-400 mt-1 px-1">
                          {new Date(msg.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} className="p-4 border-t border-slate-200 bg-white space-y-2">
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject (optional)"
                  className="input-field text-xs py-1.5"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={`Write a message to ${selectedPeer.name}...`}
                    className="input-field flex-1"
                  />
                  <button type="submit" className="btn-primary">
                    <Send className="w-4 h-4" /> Send
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="p-8 text-center text-slate-500 m-auto">
              Select a contact on the left to start messaging.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
