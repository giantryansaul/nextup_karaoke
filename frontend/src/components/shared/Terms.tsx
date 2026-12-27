import { Link } from 'react-router-dom';
import { ContactAddress, ExternalLink, LegalPage, List, P, Section } from './LegalPage';

export function Terms() {
  return (
    <LegalPage title="Terms">
      <Section heading="Using NextUp Karaoke">
        <P>
          By using NextUp Karaoke, you agree to these terms and to our{' '}
          <Link to="/privacy" style={{ color: '#f0abfc' }}>Privacy Policy</Link>. If you don't agree,
          please don't use the app.
        </P>
      </Section>

      <Section heading="YouTube">
        <P>
          NextUp Karaoke plays videos from YouTube. By using it, you also agree to be bound by the{' '}
          <ExternalLink href="https://www.youtube.com/t/terms">YouTube Terms of Service</ExternalLink>.
        </P>
        <P>
          The videos belong to their owners. We don't control them, and any video can become
          unavailable. NextUp Karaoke is not made or endorsed by YouTube or Google.
        </P>
      </Section>

      <Section heading="Please don't">
        <List>
          <li>use the app to break the law or to harass anyone</li>
          <li>try to disrupt the app or other people's parties</li>
          <li>use automated tools to create parties or run searches</li>
        </List>
      </Section>

      <Section heading="No guarantees">
        <P>
          NextUp Karaoke is free and provided as is. It may have faults, change or stop at any time.
          As far as the law allows, we aren't responsible for losses that come from using it.
        </P>
      </Section>

      <Section heading="Changes and contact">
        <P>
          We'll post any changes here with a new date. Send questions to <ContactAddress />.
        </P>
      </Section>
    </LegalPage>
  );
}
