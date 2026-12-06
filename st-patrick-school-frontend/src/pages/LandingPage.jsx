import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    BookOpen,
    CalendarCheck,
    FlaskConical,
    GraduationCap,
    MapPin,
    ShieldCheck,
    Users,
    X
} from "lucide-react";

import api from "../services/api";

import "../styles/landing.css";

// Photos live in public/images, so they are referenced by URL, not imported.
const frontWide = "/images/front-wide.jpg";
const entrance = "/images/entrance.jpg";
const field = "/images/field.jpg";
const pupilsAssembly = "/images/pupils-assembly.jpg";
const pupilsLines = "/images/pupils-lines.jpg";
const buildings = "/images/buildings.jpg";
const ecc = "/images/ecc.jpg";
const courtyard = "/images/courtyard.jpg";
const courtyardWalkway = "/images/courtyard-walkway.jpg";
const walkway = "/images/walkway.jpg";

// Change these to match the login routes in your App.jsx.
// Login routes matching App.jsx
const LOGIN_ROUTES = {
    student: "/student/login",
    teacher: "/teacher/login",
    admin: "/login"
};
const PORTALS = [
    {
        key: "student",
        icon: GraduationCap,
        title: "Student",
        text: "See your results and report card for each term.",
        action: "Student login"
    },
    {
        key: "teacher",
        icon: Users,
        title: "Teacher",
        text: "Upload scores, mark attendance and follow your class.",
        action: "Teacher login"
    },
    {
        key: "admin",
        icon: ShieldCheck,
        title: "Administrator",
        text: "Manage students, teachers and result approvals.",
        action: "Admin login"
    }
];

const FACTS = [
    ["Location", "Nto Ide, Obot Akara LGA, Akwa Ibom State"],
    ["Approved", "May 2024"],
    ["Commissioned", "31 July 2025"],
    ["Facilities", "Laboratory, modern learning facilities and a perimeter fence"]
];

const PLACES = [
    {
        src: ecc,
        title: "Early childhood classrooms",
        text: "Bright rooms with painted animal murals and child-sized tables and chairs."
    },
    {
        src: courtyard,
        title: "Classrooms around a green courtyard",
        text: "Classroom blocks face an open lawn, so every room gets light and air."
    },
    {
        src: buildings,
        title: "Playground",
        text: "A fenced play area with a slide and climbing frame next to the classroom blocks."
    },
    {
        src: field,
        title: "Sports field",
        text: "A wide, open field with a goal post, enclosed by a perimeter wall."
    },
    {
        src: pupilsAssembly,
        title: "Lit by solar power",
        text: "Solar street lights stand on the grounds where pupils gather and line up."
    }
];

const GALLERY = [
    { src: frontWide, alt: "Front of St. Patrick Model Primary School, Nto Ide" },
    { src: entrance, alt: "School entrance with steps, ramps and the ARISE logo" },
    { src: ecc, alt: "Doorways to early childhood classrooms ECC 1A and ECC 1B" },
    { src: courtyard, alt: "Classroom blocks around the courtyard lawn" },
    { src: walkway, alt: "Tiled covered walkway beside the classrooms" },
    { src: courtyardWalkway, alt: "Pupils walking along the classroom veranda" },
    { src: buildings, alt: "Classroom blocks and playground" },
    { src: field, alt: "School playing field" },
    { src: pupilsLines, alt: "Pupils in orange and green uniforms lined up on the grounds" },
    { src: pupilsAssembly, alt: "Pupils gathered near a solar street light" }
];

const formatJoinDate = (value) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
};

function LandingPage() {
    const [active, setActive] = useState(null);

    // Live school figures (public endpoint, no login needed).
    const [stats, setStats] = useState(null);
    const [statsLoading, setStatsLoading] = useState(true);
    const [statsError, setStatsError] = useState(false);

    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                const response = await api.get("/public/school-stats");

                if (!cancelled) setStats(response.data.data);
            } catch {
                if (!cancelled) setStatsError(true);
            } finally {
                if (!cancelled) setStatsLoading(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (active === null) return undefined;

        const onKeyDown = (event) => {
            if (event.key === "Escape") setActive(null);
        };

        window.addEventListener("keydown", onKeyDown);

        return () => window.removeEventListener("keydown", onKeyDown);
    }, [active]);

    return (
        <div className="lp">

            <header className="lp-header">
                <a href="#top" className="lp-brand">
                    <span className="lp-brand-mark">SP</span>
                    <span>
                        St. Patrick Model Primary School
                        <small>Nto Ide, Obot Akara</small>
                    </span>
                </a>

                <nav className="lp-nav" aria-label="Page sections">
                    <a href="#about">About</a>
                    <a href="#numbers">School figures</a>
                    <a href="#school">Around the school</a>
                    <a href="#gallery">Photos</a>
                    <a href="#login" className="lp-nav-login">Log in</a>
                </nav>
            </header>

            <section id="top" className="lp-hero">
                <img src={frontWide} alt="St. Patrick Model Primary School, Nto Ide" />
                <div className="lp-hero-shade" />
                <div className="lp-hero-text">
                    <h1>
                        A new school for the children of Nto Ide
                    </h1>
                    <p>
                        St. Patrick Model Primary School opened on 31 July 2025
                        with a laboratory, modern classrooms and a safe,
                        fenced compound.
                    </p>
                </div>
            </section>

            <section id="login" className="lp-portals" aria-label="Log in">
                {PORTALS.map(({ key, icon: Icon, title, text, action }) => (
                    <Link
                        key={key}
                        to={LOGIN_ROUTES[key]}
                        className={`lp-portal lp-portal-${key}`}
                    >
                        <Icon size={30} aria-hidden="true" />
                        <h2>{title}</h2>
                        <p>{text}</p>
                        <span className="lp-portal-action">
                            {action}
                            <ArrowRight size={17} aria-hidden="true" />
                        </span>
                    </Link>
                ))}
            </section>

            <section id="about" className="lp-about">
                <div className="lp-about-text">
                    <h2>About the school</h2>
                    <p>
                        St. Patrick Model Primary School is a rebuilt public
                        primary school at Nto Ide, in Obot Akara Local
                        Government Area. It was upgraded from St. Patrick's
                        Catholic Primary School into a model school.
                    </p>
                    <p>
                        The Akwa Ibom State Government built it under Governor
                        Umo Eno. It gives children in Nto Ide and nearby
                        villages a safe, modern place to learn, and helps
                        teachers do their work. It is part of the ARISE Agenda
                        plan to build model primary schools across the state's
                        31 Local Government Areas.
                    </p>
                    <p>
                        Governor Eno was represented at the commissioning by
                        Chief Assam E. Assam, SAN, who asked the community to
                        protect the school from vandalism and theft.
                    </p>
                </div>

                <aside className="lp-facts">
                    <img src={entrance} alt="School entrance with the ARISE logo painted on the ground" />
                    <dl>
                        {FACTS.map(([label, value]) => (
                            <div key={label}>
                                <dt>{label}</dt>
                                <dd>{value}</dd>
                            </div>
                        ))}
                    </dl>
                </aside>
            </section>

            <section id="numbers" className="lp-numbers">
                <h2>School figures</h2>
                <p className="lp-lead">
                    The number of teachers and pupils in each class, updated
                    from the school's records.
                </p>

                {statsLoading && (
                    <p className="lp-numbers-note">Loading school figures...</p>
                )}

                {statsError && (
                    <p className="lp-numbers-note" role="alert">
                        We could not load the school figures right now. Please
                        try again later.
                    </p>
                )}

                {stats && (
                    <>
                        <dl className="lp-totals">
                            <div>
                                <dt>Teachers</dt>
                                <dd>{stats.total_teachers}</dd>
                            </div>
                            <div>
                                <dt>Pupils</dt>
                                <dd>{stats.total_students}</dd>
                            </div>
                            <div>
                                <dt>Corps members</dt>
                                <dd>{stats.total_corpers}</dd>
                            </div>
                        </dl>

                        <div className="lp-table-wrap">
                            <table className="lp-class-table">
                                <caption>
                                    Pupils and teachers in each class. A
                                    teacher who teaches in more than one class
                                    is counted in each of them.
                                </caption>
                                <thead>
                                    <tr>
                                        <th scope="col">Class</th>
                                        <th scope="col">Pupils</th>
                                        <th scope="col">Teachers</th>
                                        <th scope="col">Maths teachers</th>
                                        <th scope="col">English teachers</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {stats.classes.length === 0 && (
                                        <tr>
                                            <td colSpan="5">
                                                No classes have been added yet.
                                            </td>
                                        </tr>
                                    )}

                                    {stats.classes.map((item) => (
                                        <tr key={item.class_id}>
                                            <th scope="row">{item.class_name}</th>
                                            <td>{item.total_students}</td>
                                            <td>{item.total_teachers}</td>
                                            <td>{item.maths_teachers}</td>
                                            <td>{item.english_teachers}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <h3 className="lp-corper-heading">
                            Our corps members
                        </h3>

                        {stats.corpers.length === 0 ? (
                            <p className="lp-numbers-note">
                                No corps members are registered at the moment.
                            </p>
                        ) : (
                            <div className="lp-corpers">
                                {stats.corpers.map((corper) => (
                                    <article key={`${corper.full_name}-${corper.created_at}`}>
                                        <h4>{corper.full_name}</h4>
                                        <p className="lp-corper-date">
                                            Registered on{" "}
                                            {formatJoinDate(corper.created_at)}
                                        </p>
                                        <p>
                                            {corper.bio ||
                                                "No bio has been added yet."}
                                        </p>
                                    </article>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </section>

            <section id="school" className="lp-school">
                <h2>Around the school</h2>
                <p className="lp-lead">
                    Here is what children and parents will find on the grounds.
                </p>

                <div className="lp-places">
                    {PLACES.map((place) => (
                        <article key={place.title}>
                            <img src={place.src} alt={place.title} loading="lazy" />
                            <h3>{place.title}</h3>
                            <p>{place.text}</p>
                        </article>
                    ))}

                    <article className="lp-lab">
                        <FlaskConical size={34} aria-hidden="true" />
                        <h3>Laboratory</h3>
                        <p>
                            The school has its own laboratory, a rare feature
                            for a primary school.
                        </p>
                    </article>
                </div>
            </section>

            <section className="lp-use">
                <h2>What the school portal does</h2>
                <ul>
                    <li>
                        <BookOpen size={22} aria-hidden="true" />
                        Pupils read their term results and report cards.
                    </li>
                    <li>
                        <CalendarCheck size={22} aria-hidden="true" />
                        Teachers mark attendance and upload scores.
                    </li>
                    <li>
                        <ShieldCheck size={22} aria-hidden="true" />
                        The administrator reviews results before they are published.
                    </li>
                    <li>
                        <MapPin size={22} aria-hidden="true" />
                        Find us at Nto Ide, Obot Akara LGA, Akwa Ibom State.
                    </li>
                </ul>
            </section>

            <section id="gallery" className="lp-gallery">
                <h2>Photos</h2>
                <div className="lp-grid">
                    {GALLERY.map((photo, index) => (
                        <button
                            key={photo.src}
                            type="button"
                            onClick={() => setActive(index)}
                            aria-label={`Enlarge photo: ${photo.alt}`}
                        >
                            <img src={photo.src} alt={photo.alt} loading="lazy" />
                        </button>
                    ))}
                </div>
            </section>

            <footer className="lp-footer">
                <p>St. Patrick Model Primary School, Nto Ide, Obot Akara LGA, Akwa Ibom State</p>
                <p>
                    <Link to={LOGIN_ROUTES.student}>Student</Link>
                    <Link to={LOGIN_ROUTES.teacher}>Teacher</Link>
                    <Link to={LOGIN_ROUTES.admin}>Admin</Link>
                </p>
            </footer>

            {active !== null && (
                <div
                    className="lp-lightbox"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Photo viewer"
                    onClick={() => setActive(null)}
                >
                    <button
                        type="button"
                        className="lp-lightbox-close"
                        aria-label="Close photo"
                        onClick={() => setActive(null)}
                    >
                        <X size={22} />
                    </button>
                    <img
                        src={GALLERY[active].src}
                        alt={GALLERY[active].alt}
                        onClick={(event) => event.stopPropagation()}
                    />
                </div>
            )}
        </div>
    );
}

export default LandingPage;