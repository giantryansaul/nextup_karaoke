import { ContactAddress, ExternalLink, LegalPage, List, P, Section } from './LegalPage';

// Describes what the app does today. When that changes, update this page and
// POLICY_VERSION in legal.ts so people are asked to agree again.
export function PrivacyPolicy() {
  return (
    <LegalPage title="Privacy Policy">
      <Section heading="The short version">
        <P>
          NextUp Karaoke has no accounts. We use the name you enter and the songs you add to run
          your party's queue, and delete them when the party ends. We don't sell your information
          or show our own ads.
        </P>
      </Section>

      <Section heading="YouTube">
        <P>
          NextUp Karaoke uses YouTube API Services to play videos in the YouTube player. Song
          search results and their pictures also come from YouTube.
        </P>
        <P>
          When a video or picture loads, your device connects to YouTube directly. YouTube, which is
          part of Google, can then receive information such as your IP address, set cookies or store
          similar data on your device, and show ads in its videos. The{' '}
          <ExternalLink href="https://www.google.com/policies/privacy">Google Privacy Policy</ExternalLink>{' '}
          explains how Google uses that information.
        </P>
      </Section>

      <Section heading="What we collect and why">
        <List>
          <li><strong>Party details:</strong> the names and colors people choose, including names you add for someone else, and the songs in the queue. They show whose turn it is.</li>
          <li><strong>Searches:</strong> what you type in song search, so we can find videos.</li>
          <li><strong>Technical logs:</strong> your IP address, the time, and the address of each request, which includes your search text and party code. They help us fix problems and see how much the app is used.</li>
        </List>
      </Section>

      <Section heading="Who can see it">
        <List>
          <li><strong>People at your party:</strong> anyone with the party code can see the names and the queue.</li>
          <li><strong>YouTube:</strong> our server sends it your search text, without your name or IP address.</li>
          <li><strong>Render:</strong> the company that hosts our servers and keeps our technical logs.</li>
        </List>
      </Section>

      <Section heading="How long it is kept">
        <List>
          <li><strong>Party details:</strong> until someone ends the party, or about 20 minutes after its last activity.</li>
          <li><strong>Search results:</strong> up to 24 hours, so repeated searches are faster. They are not linked to you.</li>
          <li><strong>Technical logs:</strong> up to 30 days.</li>
        </List>
      </Section>

      <Section heading="What is stored on your device">
        <P>
          Your browser's storage holds your name and color, your current party, the version of this
          policy you agreed to, and your favorite songs. Favorites stay on your device until you
          remove them or clear your browser data.
        </P>
      </Section>

      <Section heading="Deleting your information">
        <P>
          Ending the party deletes its names and queue from our server. Clearing this site's data in
          your browser deletes what is on your device. For anything else, contact us. This does not
          delete information held by YouTube.
        </P>
      </Section>

      <Section heading="Children">
        <P>
          This app is not directed at children under 13, and we do not knowingly collect information
          from them.
        </P>
      </Section>

      <Section heading="Changes">
        <P>
          We'll post any changes here with a new date. If a change affects how we use your
          information, we'll ask you to agree again.
        </P>
      </Section>

      <Section heading="Contact">
        <P>Send privacy questions, requests or complaints to <ContactAddress />.</P>
      </Section>
    </LegalPage>
  );
}
