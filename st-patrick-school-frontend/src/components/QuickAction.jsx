
function QuickAction({ title, description, icon: Icon, onClick }) {
    return (
        <button
            type="button"
            className="quick-action"
            onClick={onClick}
        >
            <div className="quick-action-icon">
                <Icon size={28} />
            </div>

            <div className="quick-action-info">
                <h3>{title}</h3>
                <p>{description}</p>
            </div>
        </button>
    );
}

export default QuickAction;
