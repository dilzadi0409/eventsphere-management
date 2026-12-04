import ExhibitorLayout from './ExhibitorLayout';
import MessagesWorkspace from '../../components/MessagesWorkspace';

export default function ExhibitorMessages() {
  return (
    <ExhibitorLayout>
      <MessagesWorkspace defaultChannel="exhibitor" title="Organizer & Exhibitor Messages" />
    </ExhibitorLayout>
  );
}
