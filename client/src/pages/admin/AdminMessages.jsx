import AdminLayout from './AdminLayout';
import MessagesWorkspace from '../../components/MessagesWorkspace';

export default function AdminMessages() {
  return (
    <AdminLayout>
      <MessagesWorkspace defaultChannel="organizer" title="Organizer Messaging" />
    </AdminLayout>
  );
}
