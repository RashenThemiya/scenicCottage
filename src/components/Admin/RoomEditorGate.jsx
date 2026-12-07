import { googleScriptEnabled } from '@/config/googleScript';
import { integrationCopy } from '@/data/integration';
import Sidebar from './Sidebar';

export default function RoomEditorGate({ children }) {
  if (!googleScriptEnabled) return children;
  return <div className="flex min-h-screen bg-gray-100"><Sidebar /><main className="p-6"><h1 className="text-2xl font-bold mb-4">{integrationCopy.staticRoomsTitle}</h1><p>{integrationCopy.staticRoomsHelp}</p></main></div>;
}
