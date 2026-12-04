import AttendeeLayout from './AttendeeLayout';
import MessagesWorkspace from '../../components/MessagesWorkspace';

export default function AttendeeMessages() {
  return (
    <AttendeeLayout>
      <MessagesWorkspace defaultChannel="inquiry" title="Exhibitor Inquiries & Messages" />
    </AttendeeLayout>
  );
}
