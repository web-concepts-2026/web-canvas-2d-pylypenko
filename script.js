const MAX_HISTORY=50;
const TOOLS={
    DRAW:'draw',
    ERASE:'erase',
    STAMP:'stamp'
};
const canvas=document.getElementById('canvas');
const ctx=canvas.getContext('2d', {willReadFrequently:true});
const colorInput=document.getElementById('color');
const sizeInput=document.getElementById('size');
const sizeValue=document.getElementById('size-value');
const buttons={
    [TOOLS.DRAW]:document.getElementById('btn-draw'),
    [TOOLS.ERASE]:document.getElementById('btn-erase'),
};
const undoButton=document.getElementById('btn-undo');
const cleanButton=document.getElementById('btn-clean');


const settings={
    tool:TOOLS.DRAW,
    color: colorInput.value,
    size:Number(sizeInput.value)
};
const  history=[];
const prevPoint={x:null, y:null};
function getCanvasPoint(event){
    const rect=canvas.getBoundingClientRect();
    return{
        x:(event.clientX-rect.left)*(canvas.width/rect.width),
        y:(event.clientY-rect.top)*(canvas.height/rect.height)
    };
}
function saveState(){
    history.push(ctx.getImageData(0,0,canvas.width,canvas.height));
    if (history.length>MAX_HISTORY){
        history.shift();
    }
    updateUndoButton();
}
function undo(){
    const previous =history.pop();
    if(previous){
        ctx.putImageData(previous, 0,0);
    }
    updateUndoButton();
}
function cleanCanvas(){
    saveState();
    ctx.clearRect(0,0, canvas.width,canvas.height);
}
function applyBrush(){
    ctx.lineWidth=settings.size;
    ctx.lineCap='round';
    ctx.lineJoin='round';
    if (settings.tool==TOOLS.ERASE){
        ctx.globalCompositeOperation='destination-out';
        ctx.strokeStyle='rgba(0, 0, 0, 1)';
    }
    else{
        ctx.globalCompositeOperation='source-over';
        ctx.strokeStyle=settings.color;
    }
}
function drawSegment(fromX,fromY,toX,toY){
    applyBrush();
    ctx.beginPath();
    ctx.moveTo(fromX,fromY);
    ctx.lineTo(toX,toY);
    ctx.stroke();
    ctx.closePath();
}
function drawDot(x,y){
    applyBrush();
    ctx.fillStyle=ctx.strokeStyle;
    ctx.beginPath();
    ctx.arc(x,y,settings.size/2,0,Math.PI*2);
    ctx.fill();
    ctx.closePath();
}
function initStateMachine(onStart,onDraw){
    const STATES={
        IDLE:'idle',
        DRAW:'draw'
    };
    let currentState=STATES.IDLE;
    return{
        next(action, x,y){
            switch(action){
                case 'down':
                    currentState=STATES.DRAW;
                    onStart(x,y);
                    break;
                case 'move':
                    if(currentState==STATES.DRAW){
                        onDraw(x,y);
                    }
                    break;
                case 'up':
                    currentState=STATES.IDLE;
                    prevPoint.x=null;
                    prevPoint.y=null;
                    break;
            }
        }
    };
}
const machine=initStateMachine(
    (x,y)=>{
        saveState();
        drawDot(x,y);
        prevPoint.x=x;
        prevPoint.y=y;
    },
    (x,y)=>{
        if (prevPoint.x==null){
            return;
        }
        drawSegment(prevPoint.x,prevPoint.y,x,y);
        prevPoint.x=x;
        prevPoint.y=y;
    }
);
function setTool(tool){
    settings.tool=tool;
    Object.entries(buttons).forEach(([name,button])=>{
        button.classList.toggle('active',name==tool);
    });
}
function updateUndoButton(){
    undoButton.disabled=history.length===0;
}
canvas.addEventListener('pointerdown',(event)=>{
    canvas.setPointerCapture(event.pointerId);
    const {x,y}=getCanvasPoint(event);
    machine.next('down',x,y);
});
canvas.addEventListener('pointermove',(event)=>{
    const {x,y}=getCanvasPoint(event);
    machine.next('move',x,y);
});
canvas.addEventListener('pointerup',(event)=>{
    const {x,y}=getCanvasPoint(event);
    machine.next('up',x,y);
});
canvas.addEventListener('pointercancel',()=>{
    machine.next('up',0,0);
});

colorInput.addEventListener('input',()=>{
    settings.color=colorInput.value;
});
sizeInput.addEventListener('input',()=>{
    settings.size=Number(sizeInput.value);
    sizeValue.textContent=sizeInput.value;
});
buttons[TOOLS.DRAW].addEventListener('click',()=>setTool(TOOLS.DRAW));
buttons[TOOLS.ERASE].addEventListener('click',()=>setTool(TOOLS.ERASE));

undoButton.addEventListener('click',undo);
cleanButton.addEventListener('click',cleanCanvas);

setTool(TOOLS.DRAW);
updateUndoButton();