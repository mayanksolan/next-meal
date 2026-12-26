import Family from '../components/Family.jsx';
import { BackLink } from '../components/Small.jsx';
import Tabs from '../components/Tabs.jsx';
import { tr } from '../logic/lang.js';
import { cameFrom } from '../state/route.js';

// The family part of Settings on its own, opened by "Add family" on Today.
export default function FamilyScreen() {
  return (
    <>
      <header className="top">
        <div>
          <BackLink />
          <h1>{tr('Add family', 'परिवार जोड़ें')}</h1>
        </div>
        <p>
          {tr(
            'Everyone you add sees and changes the same dishes and meals.',
            'जिन्हें जोड़ेंगे, वे यही डिश और खाना देखेंगे और बदल सकेंगे।',
          )}
        </p>
      </header>
      <main className="sheet">
        <Family />
      </main>
      <Tabs current={cameFrom()} />
    </>
  );
}
