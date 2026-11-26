import { Link } from 'react-router-dom'
import { buttonClassName, Button } from '../components/Button'
import { useBusiness, useDocumentTitle, usePublicData } from '../lib/hooks'
import { hydratePublicData } from '../lib/public-api'
import { formatDuration } from '../lib/time'

const STEPS = [
  {
    number: '01',
    title: 'Choose a service',
    body: 'Pick what you need. Each service shows its length up front.',
  },
  {
    number: '02',
    title: 'Pick a date and time',
    body: 'Only times the business can actually cover appear in the calendar.',
  },
  {
    number: '03',
    title: 'We review and confirm',
    body: 'Your request is reviewed by the team. You get an email when it is confirmed.',
  },
]

const NOTES = [
  {
    title: 'Requests are held by review',
    body: 'A pending request does not block the slot yet. Only a confirmed appointment does, so two people can ask for the same time and the team resolves it.',
  },
  {
    title: 'Cancel a request yourself',
    body: 'Pending requests can be cancelled from the link in your email. Once confirmed, contact the business so they can help.',
  },
  {
    title: 'You never pick a person',
    body: 'The team assigns whoever is available. You only choose what you need and when.',
  },
]

export function LandingPage() {
  useDocumentTitle('Book an appointment')
  const business = useBusiness()
  const { services, servicesError } = usePublicData()

  return (
    <div className="landing">
      <div className="container">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-hero__text">
            <span className="eyebrow">Appointments</span>
            <h1 className="landing-hero__title" id="landing-title">
              Request a time that fits.
            </h1>
            <p className="landing-hero__lead">
              Pick a service and a time; {business.businessName} reviews every
              request.
            </p>
            <div className="landing-hero__actions">
              <Link className={buttonClassName('primary')} to="/book">
                Book an appointment
              </Link>
              <Link className={buttonClassName('secondary')} to="/signin">
                Sign in
              </Link>
            </div>
          </div>

          <aside className="landing-desk card" aria-labelledby="desk-title">
            <div className="landing-desk__head">
              <h2 className="landing-desk__title" id="desk-title">
                What you can book
              </h2>
              <Link className="landing-desk__more" to="/book">
                Choose a service
              </Link>
            </div>

            {servicesError ? (
              <div className="notice notice--error landing-desk__notice" role="alert">
                <div className="stack stack--tight">
                  <p>Services could not be loaded. {servicesError}</p>
                  <div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        void hydratePublicData()
                      }}
                    >
                      Try again
                    </Button>
                  </div>
                </div>
              </div>
            ) : services.length === 0 ? (
              <p className="landing-desk__empty">
                No services are published for booking right now. Please check
                back later or contact {business.businessName}.
              </p>
            ) : (
              <ul className="landing-desk__list">
                {services.map((service) => (
                  <li className="landing-desk__row" key={service.id}>
                    <div className="landing-desk__line">
                      <h3 className="landing-desk__name">{service.name}</h3>
                      <span className="landing-desk__duration">
                        {formatDuration(service.durationMinutes)}
                      </span>
                    </div>
                    {service.description ? (
                      <p className="landing-desk__desc">{service.description}</p>
                    ) : null}
                    <Link
                      className="landing-desk__book"
                      to={`/book/${service.id}`}
                    >
                      Book this service
                      <span className="visually-hidden">
                        : {service.name}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </section>

        <section className="landing-how" aria-labelledby="how-title">
          <h2 className="landing-how__title" id="how-title">
            How a request becomes a booking.
          </h2>
          <ol className="landing-how__list">
            {STEPS.map((step) => (
              <li className="landing-how__item" key={step.number}>
                <span className="landing-how__num">{step.number}</span>
                <h3 className="landing-how__name">{step.title}</h3>
                <p className="landing-how__body">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="landing-notes" aria-labelledby="notes-title">
          <h2 className="landing-notes__title" id="notes-title">
            Before you book
          </h2>
          <dl className="landing-notes__list">
            {NOTES.map((note) => (
              <div className="landing-notes__row" key={note.title}>
                <dt className="landing-notes__name">{note.title}</dt>
                <dd className="landing-notes__body">{note.body}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <div className="landing-band">
        <div className="container landing-band__inner">
          <p className="landing-band__line">
            Payment happens at the business location, not online.
          </p>
          <Link className={buttonClassName('secondary', 'btn--on-navy')} to="/book">
            Book an appointment
          </Link>
        </div>
      </div>
    </div>
  )
}
