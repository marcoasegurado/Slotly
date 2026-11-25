import { Link } from 'react-router-dom'
import { listServices } from '../lib/api'
import { useAsync, useDocumentTitle, useBusiness } from '../lib/hooks'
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
  const services = useAsync(() => listServices(), [])

  return (
    <div className="landing" data-theme="newsprint">
      <div className="container">
        <section className="hero" aria-labelledby="landing-title">
          <div className="hero__text">
            <h1 className="hero__title" id="landing-title">
              Request a time that fits.
            </h1>
            <p className="hero__lead">
              Pick a service and a time; {business.businessName} reviews every
              request.
            </p>
            <div className="hero__actions">
              <Link className="btn btn--primary" to="/book">
                Book an appointment
              </Link>
              <Link className="btn btn--quiet" to="/signin">
                Sign in
              </Link>
            </div>
          </div>

          <aside className="desk" aria-labelledby="desk-title">
            <div className="desk__head">
              <h2 className="desk__title" id="desk-title">
                What you can book
              </h2>
              <Link className="desk__more" to="/book">
                Choose a service
              </Link>
            </div>

            {services.loading && !services.data ? (
              <div className="desk__list" aria-hidden="true">
                {[0, 1, 2].map((key) => (
                  <div className="desk__row desk__row--skeleton" key={key}>
                    <span className="desk__sk" style={{ width: '46%' }} />
                    <span className="desk__sk" style={{ width: '82%' }} />
                  </div>
                ))}
              </div>
            ) : services.error ? (
              <p className="desk__error">
                Services could not be loaded. {services.error.message}
              </p>
            ) : (
              <ol className="desk__list">
                {(services.data ?? []).map((service) => (
                  <li className="desk__row" key={service.id}>
                    <div className="desk__line">
                      <span className="desk__name">{service.name}</span>
                      <span className="desk__duration">
                        {formatDuration(service.durationMinutes)}
                      </span>
                    </div>
                    <p className="desk__desc">{service.description}</p>
                    <Link className="desk__book" to={`/book/${service.id}`}>
                      Book this service
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </aside>
        </section>

        <section className="how" aria-labelledby="how-title">
          <h2 className="how__title" id="how-title">
            How a request becomes a booking.
          </h2>
          <ol className="how__list">
            {STEPS.map((step) => (
              <li className="how__item" key={step.number}>
                <span className="how__num">{step.number}</span>
                <h3 className="how__name">{step.title}</h3>
                <p className="how__body">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="notes" aria-labelledby="notes-title">
          <h2 className="notes__title" id="notes-title">
            Before you book
          </h2>
          <dl className="notes__list">
            {NOTES.map((note) => (
              <div className="notes__row" key={note.title}>
                <dt className="notes__name">{note.title}</dt>
                <dd className="notes__body">{note.body}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className="band">
        <div className="container band__inner">
          <p className="band__line">
            Payment happens at the business location, not online.
          </p>
          <Link className="btn btn--primary" to="/book">
            Book an appointment
          </Link>
        </div>
      </section>
    </div>
  )
}
