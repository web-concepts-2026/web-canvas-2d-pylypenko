const canvas=document.getElementById('canvas');
const ctx=canvas.getContext('2d', {willReadFrequently:true});
const colorInput=document.getElementById('color');
const sizeInput=document.getElementById('size');
const sizeValue=document.getElementById('size-value');

const settings={
    color: colorInput.value,
    size:Number(sizeInput.value)
};
const prevPoint={x:null, y:null};
function getCanvasPoint(event){
    const rect=canvas.getBoundingClientRect();
    return{
        x:(event.clientX-rect.left)*(canvas.width/rect.width),
        y:(event.clientY-rect.top)*(canvas.height/rect.height)
    };
}
function applyBrush(){
    ctx.lineWidth=settings.size;
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.strokeStyle=settings.color;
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
